# ChatSim Design Guidelines

## Design Approach
**Reference-Based:** iOS iMessage aesthetic with modern messaging app conventions. Draw inspiration from iMessage, WhatsApp, and Telegram while maintaining legal distinctiveness through custom implementation and unique AI persona features.

## Core Design Principles
- **Familiar & Intuitive:** Users should feel immediately comfortable with standard messaging patterns
- **Clean & Focused:** Remove visual noise to highlight conversations
- **Responsive Hierarchy:** Clear information architecture from conversation list to individual messages

## Typography System

**Font Family:** System font stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto)

**Hierarchy:**
- Page titles: text-2xl font-semibold
- Contact names: text-base font-semibold
- Message previews: text-sm font-normal
- Timestamps: text-xs font-normal
- Message bubbles: text-base font-normal
- Input fields: text-base font-normal

## Layout & Spacing

**Spacing Primitives:** Use Tailwind units of 2, 3, 4, 6, 8 for consistent rhythm
- Component padding: p-3, p-4
- Section gaps: gap-2, gap-3
- Message spacing: space-y-2, space-y-3
- Screen margins: px-4, py-3

**Layout Structure:**
- Full-height viewport layouts (h-screen)
- Fixed headers with remaining scrollable content
- Conversation list: Divide into header (fixed) + scrollable list
- Message screen: Header (fixed) + message area (flex-1, scrollable) + input bar (fixed bottom)

## Component Library

### Home Page - Conversation List

**Header Bar:**
- Full-width fixed top bar (h-14)
- Title centered or left-aligned
- Action buttons (edit, compose) positioned right
- Subtle bottom border separator

**Conversation Items:**
- Horizontal layout with avatar (left) + content (flex-1) + metadata (right)
- Avatar: Circular, w-12 h-12, initials or icon centered
- Content area: Contact name (top) + message preview (bottom, truncated single line)
- Metadata: Timestamp (top-right), unread badge if applicable
- Full-width touch targets (py-3, px-4)
- Divider lines between items (border-b)
- Hover/active state backgrounds for interactivity

**Empty States:**
- Centered messaging when no conversations exist
- Icon + text stack with generous spacing (gap-4)

### Message Screen

**Header Bar:**
- Back button (left) with chevron icon
- Contact name/avatar (center)
- Info button (right)
- Maintains h-14 consistency with home header

**Message Area:**
- Flex-1 scrollable container with padding (px-4, pb-4)
- Messages stack vertically (space-y-2)
- Sender messages: Right-aligned, max-w-[70%] ml-auto
- Received messages: Left-aligned, max-w-[70%] mr-auto
- Bubble styling: Rounded corners (rounded-2xl), padding (px-4 py-2)
- Timestamp below each message (text-xs, mt-1)
- Message groups: Reduce spacing between consecutive messages from same sender

**Input Bar:**
- Fixed bottom container (border-t)
- Horizontal layout: Text input (flex-1) + send button
- Input field: Rounded background (rounded-full), padding (px-4 py-2)
- Send button: Icon-only, circular or square with icon
- Container padding: p-3

### AI Persona Cards (Home Page Enhancement)
- Horizontal scroll section above conversations
- Card layout: Avatar + name stacked, rounded container
- Cards: w-20 flex-shrink-0, gap-3 between cards
- Quick-start feature for new conversations

## Interaction Patterns

**Navigation:**
- Tap conversation → Navigate to message screen
- Back button → Return to home
- Smooth page transitions (slide or fade)

**Message Sending:**
- Enter key or send button triggers message
- Optimistic UI: Show sent message immediately
- Loading state while awaiting AI response
- New AI messages animate in from top

**Scrolling:**
- Auto-scroll to bottom on new messages
- Maintain scroll position when viewing history
- Pull-to-refresh capability on conversation list

## Visual Rhythm

**Vertical Spacing:**
- Screen top padding: pt-2
- Content sections: space-y-3 to space-y-4
- List items: py-3 each
- Message groups: space-y-2 within, space-y-4 between groups

**Horizontal Alignment:**
- Conversation list: Consistent left margin (pl-4)
- Messages: Asymmetric (sender right, received left)
- Input elements: Centered with side padding (px-4)

## Accessibility & Usability

- Minimum touch targets: 44px height for interactive elements
- Clear visual feedback on all tappable areas
- Input focus states with visible indicators
- Semantic HTML structure for screen readers
- Adequate contrast for all text (handled via color implementation)
- Support for system font scaling

## Mobile-First Considerations

- Single-column layouts throughout
- Fixed headers to preserve screen real estate
- Bottom-positioned input for thumb accessibility
- Swipe gestures for delete/archive (future enhancement area)
- Optimized for 375px-428px viewport widths
- Touch-friendly spacing between interactive elements

## Animations (Minimal)

- Page transitions: Slide (300ms) or simple fade
- Message send: Gentle scale-in on receive
- Typing indicator: Subtle pulse (if implemented)
- No distracting scroll effects or excessive motion