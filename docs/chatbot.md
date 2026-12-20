# Haazir support chatbot

The customer workspace includes a small support widget. It is an authenticated
FAQ assistant, not a general-purpose model or a booking agent.

## Configuration

In `backend/.env` (never frontend or Git):

```env
ANTHROPIC_API_KEY=your_private_anthropic_api_key
ANTHROPIC_MODEL=claude-haiku-4-5
```

The model is configurable; Haiku 4.5 is the default. Restart the backend after
editing .env. No migration, SDK or additional npm dependency is required.
If the key is missing the widget reports that support is unavailable.

## Contract

- GET /api/chatbot/status: {enabled: boolean} (configuration state only).
- POST /api/chatbot/message: {message: string}, trimmed, 1–600 characters.
  Returns {topic, reply, path?}; path is an approved internal navigation link.
- Both endpoints require an authenticated CUSTOMER token; 401/403 otherwise.
- Rate limit: 10 messages per customer per minute, 60 total per minute and
  four concurrent calls (single instance). 429 on excess; 503 on disabled or
  failed upstream. Anthropic calls time out after 12 seconds.

## Scope and privacy

The backend uses Anthropic's Messages API only to classify the text into one
of a fixed list of Haazir support topics. The server, not the model, writes
the actual answer from constants/support-topics.ts. Unknown, off-topic and
malformed outputs fail closed to the same Haazir-only refusal. There are no
model tools, website scraping, dynamic database queries or account actions.
This prevents arbitrary generated text from reaching the customer, even if
a classifier is tricked into choosing an allowed topic.

Only the current user-typed question is sent to Anthropic, with common email,
Pakistani mobile, UUID and Anthropic-key patterns redacted. Redaction is not
a guarantee for all personal data, so the widget asks customers not to enter
personal information. No private bookings, authentication tokens, database
records or full transcript are sent. Chat history is browser memory only and
cleared on logout or reload. Answers are English, and questions can be in
natural language (including Roman Urdu depending on model classification).
The assistant cannot retrieve individual booking statuses or place bookings.

## Ownership

Backend modules/chatbot and a marketplace module import; frontend
features/chatbot plus mounting in the existing customer workspace. No
provider/admin frontend or shared entity changes. No new database tables.
