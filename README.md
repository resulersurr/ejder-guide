# EjderChat

Modern, production-ready real-time messaging mobile app built with React Native + Expo + Supabase.

## Tech Stack

- React Native (0.81) + Expo (~54)
- TypeScript + Expo Router v6
- Supabase Backend (Auth, Realtime, PostgreSQL, Storage)
- Zustand State Management
- Dark-first modern UI design

## Features

- Authentication (Login, Register, Password Reset)
- Real-time messaging with Supabase Realtime
- Chat list with online status, last message preview, unread badges
- Profile management with avatar, status, online/offline
- Search users & start new conversations
- Pull-to-refresh, loading skeletons, responsive design

## Project Structure

```
app/
  (auth)/          -- Auth screens (login, register, forgot-password)
  (app)/           -- Main app screens (chat list, chat, profile, new-chat)
components/
  chat/            -- ChatBubble, ChatListItem
  common/          -- Avatar, Skeleton
hooks/             -- Custom hooks (useCreateConversation)
services/          -- Supabase client
store/             -- Zustand stores (auth, chat, theme)
types/             -- TypeScript types
constants/         -- Colors, theme constants
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Run the Supabase schema in `supabase_schema.sql` via the Supabase SQL Editor.

4. Start the app:
   ```bash
   npx expo start
   ```

## Supabase Schema Summary

- `profiles` -- extends auth.users with avatar, status, online state
- `conversations` -- chat threads
- `conversation_participants` -- many-to-many membership
- `messages` -- chat messages (text/image/audio)
- Storage bucket `avatars` -- profile pictures
