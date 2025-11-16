# ChatSim - AI Message Conversations

## Overview
ChatSim is an iMessage-inspired chat application where users can have conversations with multiple AI personas. The app features a clean, iOS-style interface with real-time messaging and persistent conversation history.

## Project Architecture

### Tech Stack
- **Frontend**: React, TypeScript, Wouter (routing), TanStack Query, Tailwind CSS
- **Backend**: Express.js, Node.js
- **AI**: OpenAI API (GPT-5)
- **Storage**: In-memory storage (MemStorage)
- **UI Components**: Shadcn/ui (Radix UI primitives)

### Design System
- **Colors**: iMessage blue (#007AFF) for sent messages, light gray for received messages
- **Typography**: System font stack (-apple-system, SF Pro-inspired)
- **Layout**: Mobile-first, full-height viewport with fixed headers
- **Spacing**: Consistent rhythm using Tailwind units (2, 3, 4, 6, 8)

## Data Models

### Personas
AI characters with unique personalities:
- `id`: Unique identifier
- `name`: Display name
- `avatar`: Avatar URL or emoji
- `description`: Brief description
- `systemPrompt`: OpenAI system prompt defining personality

### Conversations
One conversation per persona:
- `id`: Auto-generated UUID
- `personaId`: Reference to persona
- `lastMessageAt`: Timestamp of last message
- `lastMessagePreview`: Preview text for conversation list
- `archived`: Boolean flag for archiving conversations (default: false)

### Messages
Individual chat messages:
- `id`: Auto-generated UUID
- `conversationId`: Reference to conversation
- `content`: Message text
- `isUser`: "true" or "false" string
- `createdAt`: Timestamp

## Features Implemented

### Home Page (`/`)
- Conversation list with avatars, names, message previews, and timestamps
- Archive/unarchive and delete buttons for each conversation
- Toggle between active and archived conversations view
- Message search across all conversations
- Custom persona creation with DiceBear avatars
- Persona deletion (default personas protected)
- AI persona quick-start cards (horizontal scroll)
- Empty state when no conversations exist
- Smooth navigation to chat screens

### Message Screen (`/chat/:personaId`)
- iMessage-style chat bubbles (blue for user, gray for AI)
- Animated typing indicator (3 bouncing dots) while AI responds
- Real-time message sending and receiving
- Auto-scroll to latest messages
- Loading states during AI responses
- Back navigation to home

### AI Personas
Pre-configured personas with distinct personalities:
- Alex (Helpful Assistant)
- Maya (Creative Writer)
- Sam (Tech Expert)
- Jordan (Casual Friend)

## API Endpoints

### Personas
- `GET /api/personas` - List all AI personas
- `GET /api/personas/:id` - Get specific persona
- `POST /api/personas` - Create custom persona (validates ID uniqueness, returns 409 on conflict)
- `DELETE /api/personas/:id` - Delete persona (cascades to conversations and messages, protects default personas)

### Conversations
- `GET /api/conversations` - List all active (non-archived) conversations
- `GET /api/conversations?archived=true` - List archived conversations
- `DELETE /api/conversations/:id` - Delete conversation and all its messages
- `PATCH /api/conversations/:id/archive` - Archive or unarchive a conversation

### Messages
- `GET /api/messages/:personaId` - Get messages for a conversation
- `POST /api/messages/:personaId` - Send message and get AI response
- `GET /api/search?q={query}` - Search messages across all conversations (returns up to 50 results)

## File Structure
```
client/
  src/
    pages/
      home.tsx          - Conversation list page
      chat.tsx          - Message screen
    components/ui/      - Shadcn components
    lib/
      queryClient.ts    - TanStack Query setup
server/
  index.ts            - Express server entry
  routes.ts           - API route handlers
  storage.ts          - In-memory storage implementation
  openai.ts           - OpenAI integration
shared/
  schema.ts           - TypeScript types and Zod schemas
```

## Development Notes

### OpenAI Integration
- Uses GPT-5 model (released August 7, 2025)
- System prompts define AI persona personalities
- Responses are streamed and saved as messages

### Storage Pattern
- PostgreSQL database via Drizzle ORM
- DatabaseStorage implements IStorage interface
- All personas pre-seeded on startup (4 default personas)
- Conversations created on first message to a persona
- Message history preserved per conversation
- Conversations can be archived (soft delete) or permanently deleted
- CASCADE deletion: Deleting persona → deletes conversations → deletes messages

### UI/UX Patterns
- Mobile-first responsive design
- Optimistic UI updates
- Loading skeletons for async operations
- Touch-friendly 44px minimum tap targets
- Smooth transitions and animations

## Environment Variables
- `OPENAI_API_KEY` - Required for AI responses
- `SESSION_SECRET` - Express session secret

## Recent Changes
- 2025-11-12: Major feature updates
  - **Database Migration**: Migrated from in-memory storage to PostgreSQL with Drizzle ORM
  - **Custom Personas**: Users can create and delete custom AI personas with unique IDs
  - **Message Search**: Full-text search across all messages with persona context
  - **Typing Indicators**: Animated 3-dot indicator while AI generates responses
  - **Conversation Management**: Archive/unarchive and delete conversations
  - **Archive Toggle**: Switch between active and archived conversations view
  - All features tested with end-to-end playwright tests

- 2025-11-12: Initial MVP implementation
  - Created iMessage-inspired chat interface with iOS blue color scheme
  - Implemented 4 AI personas (Alex, Maya, Sam, Jordan) with distinct personalities
  - Built home page with conversation list and persona quick-start cards
  - Built chat screen with message bubbles, timestamps, and input bar
  - Integrated OpenAI GPT-5 for AI responses
  - Added Zod validation for message payloads
  - DiceBear API avatars for personas
