import {
  type Persona,
  type InsertPersona,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type ConversationWithPersona,
  type MessageSearchResult,
  personas,
  conversations,
  messages,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, like } from "drizzle-orm";

/* ============================================================
   INTERFACE
============================================================ */
export interface IStorage {
  getAllPersonas(): Promise<Persona[]>;
  getPersona(id: string): Promise<Persona | undefined>;
  createPersona(persona: InsertPersona): Promise<Persona>;
  deletePersona(id: string): Promise<void>;

  getAllConversations(options?: {
    archived?: boolean;
  }): Promise<ConversationWithPersona[]>;
  getConversationByPersonaId(
    personaId: string
  ): Promise<Conversation | undefined>;
  createConversation(
    conversation: InsertConversation
  ): Promise<Conversation>;
  updateConversation(
    id: string,
    updates: Partial<Conversation>
  ): Promise<Conversation | undefined>;
  deleteConversation(id: string): Promise<void>;

  getMessagesByConversationId(
    conversationId: string
  ): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  searchMessages(query: string): Promise<MessageSearchResult[]>;
}

/* ============================================================
   STORAGE IMPLEMENTATION
============================================================ */
export class DatabaseStorage implements IStorage {
  async getAllPersonas(): Promise<Persona[]> {
    return await db.select().from(personas);
  }

  async getPersona(id: string): Promise<Persona | undefined> {
    const [persona] = await db
      .select()
      .from(personas)
      .where(eq(personas.id, id));
    return persona || undefined;
  }

  async createPersona(insertPersona: InsertPersona): Promise<Persona> {
    const [persona] = await db
      .insert(personas)
      .values(insertPersona)
      .returning();
    return persona;
  }

  async deletePersona(id: string): Promise<void> {
    const personaConversations = await db
      .select()
      .from(conversations)
      .where(eq(conversations.personaId, id));

    for (const c of personaConversations) {
      await db
        .delete(messages)
        .where(eq(messages.conversationId, c.id));
    }

    await db
      .delete(conversations)
      .where(eq(conversations.personaId, id));

    await db.delete(personas).where(eq(personas.id, id));
  }

  async getAllConversations(options?: {
    archived?: boolean;
  }): Promise<ConversationWithPersona[]> {
    const archivedFilter = options?.archived ?? false;

    const results = await db
      .select()
      .from(conversations)
      .where(eq(conversations.archived, archivedFilter))
      .leftJoin(personas, eq(conversations.personaId, personas.id))
      .orderBy(desc(conversations.lastMessageAt));

    return results
      .filter((row) => row.personas !== null)
      .map((row) => ({
        ...row.conversations,
        persona: row.personas!,
      }));
  }

  async getConversationByPersonaId(
    personaId: string
  ): Promise<Conversation | undefined> {
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.personaId, personaId));

    return conversation || undefined;
  }

  async createConversation(
    insertConversation: InsertConversation
  ): Promise<Conversation> {
    const [conversation] = await db
      .insert(conversations)
      .values(insertConversation)
      .returning();
    return conversation;
  }

  async updateConversation(
    id: string,
    updates: Partial<Conversation>
  ): Promise<Conversation | undefined> {
    const [conversation] = await db
      .update(conversations)
      .set(updates)
      .where(eq(conversations.id, id))
      .returning();
    return conversation || undefined;
  }

  async deleteConversation(id: string): Promise<void> {
    await db
      .delete(messages)
      .where(eq(messages.conversationId, id));
    await db
      .delete(conversations)
      .where(eq(conversations.id, id));
  }

  async getMessagesByConversationId(
    conversationId: string
  ): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async createMessage(
    insertMessage: InsertMessage
  ): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values({
        ...insertMessage,
        isUser: insertMessage.isUser as "true" | "false",
      })
      .returning();
    return message;
  }

  async searchMessages(
    query: string
  ): Promise<MessageSearchResult[]> {
    const results = await db
      .select()
      .from(messages)
      .leftJoin(conversations, eq(messages.conversationId, conversations.id))
      .leftJoin(personas, eq(conversations.personaId, personas.id))
      .where(like(messages.content, `%${query}%`))
      .orderBy(desc(messages.createdAt))
      .limit(50);

    return results
      .filter(
        (row) =>
          row.conversations !== null && row.personas !== null
      )
      .map((row) => ({
        ...row.messages,
        conversation: row.conversations!,
        persona: row.personas!,
      }));
  }
}

/* ============================================================
   SEED: FORCE INSERT OR UPDATE ALL PERSONAS
============================================================ */

const ALL_PERSONAS: InsertPersona[] = [
  // ---- 16 PERSONAS TOTAL (4 originals + 12 new) ----
  { id: "alex", name: "Alex", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Alex", description: "Helpful Assistant", systemPrompt: "You are Alex..." },
  { id: "maya", name: "Maya", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Maya", description: "Creative Writer", systemPrompt: "You are Maya..." },
  { id: "sam", name: "Sam", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sam", description: "Tech Expert", systemPrompt: "You are Sam..." },
  { id: "jordan", name: "Jordan", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan", description: "Casual Friend", systemPrompt: "You are Jordan..." },

  { id: "luna", name: "Luna", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Luna", description: "Mysterious flirt", systemPrompt: "You are Luna..." },
  { id: "kai", name: "Kai", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Kai", description: "Chill athlete", systemPrompt: "You are Kai..." },
  { id: "ivy", name: "Ivy", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ivy", description: "Playful troublemaker", systemPrompt: "You are Ivy..." },
  { id: "theo", name: "Theo", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Theo", description: "Philosophical mind", systemPrompt: "You are Theo..." },
  { id: "nova", name: "Nova", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Nova", description: "Chaotic Gen-Z energy", systemPrompt: "You are Nova..." },
  { id: "ryu", name: "Ryu", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ryu", description: "Stoic warrior", systemPrompt: "You are Ryu..." },
  { id: "ember", name: "Ember", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ember", description: "Dark and funny", systemPrompt: "You are Ember..." },
  { id: "blake", name: "Blake", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Blake", description: "Business mindset", systemPrompt: "You are Blake..." },
  { id: "zoe", name: "Zoe", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe", description: "Artistic soul", systemPrompt: "You are Zoe..." },
  { id: "caleb", name: "Caleb", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Caleb", description: "The funny one", systemPrompt: "You are Caleb..." },
  { id: "aria", name: "Aria", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aria", description: "Healing energy", systemPrompt: "You are Aria..." },
  { id: "jax", name: "Jax", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jax", description: "Competitive gamer", systemPrompt: "You are Jax..." },
];

/* ============================================================
   FORCE INSERT OR UPDATE
============================================================ */
async function seedAllPersonas() {
  for (const persona of ALL_PERSONAS) {
    const exists = await db
      .select()
      .from(personas)
      .where(eq(personas.id, persona.id));

    if (exists.length === 0) {
      await db.insert(personas).values(persona);
    } else {
      await db
        .update(personas)
        .set(persona)
        .where(eq(personas.id, persona.id));
    }
  }

  console.log("✅ All personas synced.");
}

export const storage = new DatabaseStorage();

seedAllPersonas().catch(console.error);
