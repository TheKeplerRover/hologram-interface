# Hologram Interface

A voice-driven browser interface for rendering hologram-style 3D scenes with Three.js.

The app is designed for a simple DIY projection setup: a phone or tablet displays a four-way mirrored canvas, and a transparent pyramid/cone reflects the image into a floating object.

## What It Does

- Uses browser speech recognition for voice commands.
- Maps intent to reusable 3D presets.
- Renders animated Three.js scenes into a four-view hologram layout.
- Supports separate control and display modes for multi-device setups.
- Provides optional serverless endpoints for LLM intent generation and speech-to-text.

## Modes

```text
/?mode=control   voice/control surface
/?mode=display   full-screen hologram output
/                standalone mode
```

## Architecture

```text
Voice command
  -> browser speech recognition or STT endpoint
  -> local preset matching
  -> optional LLM intent generation
  -> Three.js scene builder
  -> mirrored hologram viewport
```

The fastest path is local preset matching. The LLM path is used when the command does not map cleanly to a built-in shape.

## Local Run

```bash
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
http://localhost:3000?mode=control
http://localhost:3000?mode=display
```

Microphone access requires `localhost` or HTTPS.

## Optional Environment Variables

Create `.env.local` if you want the serverless AI endpoints:

```bash
ANTHROPIC_API_KEY=your_anthropic_key
GROQ_API_KEY=your_groq_key
Google_Vertex_AI_Key=your_google_key
```

The core visual demo can still run without these keys.

## Files

```text
index.html       main hologram UI and Three.js renderer
api/claude.js    optional LLM intent endpoint
api/transcribe.js optional Groq Whisper transcription endpoint
api/state.js     simple control/display state sync endpoint
SPEC.md          original product and interaction spec
```

## Status

Experimental interface prototype. It is a creative interaction piece, not a production agent system.
