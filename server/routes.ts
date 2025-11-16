import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getChatResponse } from "./openai";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all AI personas
  app.get("/api/personas", async (_req, res) => {
    try {
      const personas = await storage.getAllPersonas();
      res.json(personas);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch personas" });
    }
  });

  // Get specific persona
  app.get("/api/personas/:id", async (req, res) => {
    try {
      const persona = await storage.getPersona(req.params.id);
      if (!persona) {
        return res.status(404).json({ error: "Persona not found" });
      }
      res.json(persona);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch persona" });
    }
  });

  // Create a new persona
  app.post("/api/personas", async (req, res) => {
    try {
      const personaSchema = z.object({
        id: z.string().min(1).regex(/^[a-z0-9-]+$/),
        name: z.string().min(1).max(50),
        avatar: z.string().url(),
        description: z.string().min(1).max(100),
        systemPrompt: z.string().min(1).max(1000),
      });

      const validationResult = personaSchema.safeParse(req.body);

      if (!validationResult.success) {
        return res.status(400).json({
          error: "Invalid persona data",
          details: validationResult.error.errors,
        });
      }

      // Check if persona with this ID already exists
      const existing = await storage.getPersona(validationResult.data.id);
      if (existing) {
        return res.status(409).json({ 
          error: "A persona with this ID already exists. Please choose a different ID." 
        });
      }

      const persona = await storage.createPersona(validationResult.data);
      res.status(201).json(persona);
    } catch (error) {
      console.error("Error creating persona:", error);
      res.status(500).json({ error: "Failed to create persona" });
    }
  });

  // Delete a persona
  app.delete("/api/personas/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Don't allow deleting default personas
      const defaultIds = ["alex", "maya", "sam", "jordan"];
      if (defaultIds.includes(id)) {
        return res.status(400).json({ error: "Cannot delete default personas" });
      }

      await storage.deletePersona(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting persona:", error);
      res.status(500).json({ error: "Failed to delete persona" });
    }
  });

  // Get all conversations (with optional archived filter)
  app.get("/api/conversations", async (req, res) => {
    try {
      // Parse archived query parameter
      const archivedParam = req.query.archived as string | undefined;
      let archived: boolean | undefined;
      
      if (archivedParam === "true") {
        archived = true;
      } else if (archivedParam === "false") {
        archived = false;
      }
      // If archivedParam is undefined, use default (false) from storage
      
      const conversations = await storage.getAllConversations({ archived });
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Delete a conversation
  app.delete("/api/conversations/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  });

  // Archive/unarchive a conversation
  app.patch("/api/conversations/:id/archive", async (req, res) => {
    try {
      const { id } = req.params;
      const { archived } = req.body;
      
      // Validate archived field
      if (typeof archived !== "boolean") {
        return res.status(400).json({ error: "archived must be a boolean" });
      }

      const conversation = await storage.updateConversation(id, { archived });
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      
      res.json(conversation);
    } catch (error) {
      console.error("Error archiving conversation:", error);
      res.status(500).json({ error: "Failed to archive conversation" });
    }
  });

  // Search messages
  app.get("/api/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      
      if (!query || query.trim().length === 0) {
        return res.json([]);
      }

      const messages = await storage.searchMessages(query.trim());
      res.json(messages);
    } catch (error) {
      console.error("Error searching messages:", error);
      res.status(500).json({ error: "Failed to search messages" });
    }
  });

  // Get messages for a conversation by persona ID
  app.get("/api/messages/:personaId", async (req, res) => {
    try {
      const { personaId } = req.params;

      // Find or create conversation
      let conversation = await storage.getConversationByPersonaId(personaId);
      if (!conversation) {
        conversation = await storage.createConversation({
          personaId,
          lastMessagePreview: null,
        });
      }

      const messages = await storage.getMessagesByConversationId(conversation.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send a message and get AI response
  app.post("/api/messages/:personaId", async (req, res) => {
    try {
      const { personaId } = req.params;
      
      // Validate request body with Zod schema for content only
      const messageContentSchema = z.object({
        content: z.string().min(1, "Message content cannot be empty"),
      });
      
      const validationResult = messageContentSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid message format",
          details: validationResult.error.errors 
        });
      }
      
      const { content } = validationResult.data;

      // Get persona
      const persona = await storage.getPersona(personaId);
      if (!persona) {
        return res.status(404).json({ error: "Persona not found" });
      }

      // Find or create conversation
      let conversation = await storage.getConversationByPersonaId(personaId);
      if (!conversation) {
        conversation = await storage.createConversation({
          personaId,
          lastMessagePreview: null,
        });
      }

      // Save user message
      const userMessage = await storage.createMessage({
        conversationId: conversation.id,
        content: content.trim(),
        isUser: "true",
      });

      // Get conversation history for context
      const messages = await storage.getMessagesByConversationId(conversation.id);
      const conversationHistory = messages
        .filter((msg) => msg.id !== userMessage.id)
        .map((msg) => ({
          role: (msg.isUser === "true" ? "user" : "assistant") as "user" | "assistant",
          content: msg.content,
        }));

      // Get AI response
      const aiResponse = await getChatResponse(
        persona.systemPrompt,
        conversationHistory,
        content.trim()
      );

      // Save AI message
      const aiMessage = await storage.createMessage({
        conversationId: conversation.id,
        content: aiResponse,
        isUser: "false",
      });

      // Update conversation metadata
      await storage.updateConversation(conversation.id, {
        lastMessageAt: new Date(),
        lastMessagePreview: aiResponse.length > 100 ? aiResponse.slice(0, 100) + "..." : aiResponse,
      });

      res.json({ userMessage, aiMessage });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
