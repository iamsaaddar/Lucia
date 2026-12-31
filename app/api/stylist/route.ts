import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient } from '@/lib/gemini';
import {
  STUDIO_MOODS,
  WARDROBE_OUTFITS,
  type OutfitId,
  type StudioMoodId,
} from '@/lib/wardrobeCatalog';

const OUTFIT_IDS = WARDROBE_OUTFITS.map((o) => o.id);
const MOOD_IDS = STUDIO_MOODS.map((m) => m.id);

const STYLIST_SCHEMA = {
  type: 'object',
  properties: {
    outfitId: {
      type: 'string',
      enum: OUTFIT_IDS,
    },
    moodId: {
      type: 'string',
      enum: MOOD_IDS,
    },
    headline: {
      type: 'string',
      description: 'Short editorial pairing title, 2-4 words.',
    },
    note: {
      type: 'string',
      description: 'One concise sentence explaining why this outfit and lighting fit the scene.',
    },
  },
  required: ['outfitId', 'moodId', 'headline', 'note'],
};

const SYSTEM_INSTRUCTION = `You are a lead stylist for Lucia's Vice City wardrobe studio.
Pick the single best outfitId and studio moodId from the available wardrobe that matches the user's scene or vibe description.
Available outfits:
${WARDROBE_OUTFITS.map((o) => `- "${o.id}": ${o.name} (${o.tag}) — ${o.description}`).join('\n')}
Available moods:
${STUDIO_MOODS.map((m) => `- "${m.id}": ${m.label}`).join('\n')}
Keep headline punchy and note crisp (one sentence max).`;

export async function POST(req: NextRequest) {
  let body: { prompt?: unknown; currentOutfitId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (prompt.length < 3) {
    return NextResponse.json(
      { error: 'Describe a scene or vibe in at least a few words.' },
      { status: 400 }
    );
  }
  if (prompt.length > 320) {
    return NextResponse.json(
      { error: 'Keep your styling note under 320 characters.' },
      { status: 400 }
    );
  }

  let ai;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server API key is not configured.';
    return NextResponse.json({ error: `${message} Check Settings > Secrets.` }, { status: 500 });
  }

  try {
    const current =
      typeof body.currentOutfitId === 'string' ? body.currentOutfitId : 'starter-tank-denim';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: `Style Lucia for this moment: "${prompt}". Currently wearing "${current}".`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: STYLIST_SCHEMA,
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      return NextResponse.json(
        { error: 'Stylist returned an empty recommendation. Please try again.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(text) as {
      outfitId?: string;
      moodId?: string;
      headline?: string;
      note?: string;
    };

    const outfitId: OutfitId = OUTFIT_IDS.includes(parsed.outfitId as OutfitId)
      ? (parsed.outfitId as OutfitId)
      : 'starter-tank-denim';
    const moodId: StudioMoodId = MOOD_IDS.includes(parsed.moodId as StudioMoodId)
      ? (parsed.moodId as StudioMoodId)
      : 'studio-ivory';

    return NextResponse.json({
      outfitId,
      moodId,
      headline:
        typeof parsed.headline === 'string' && parsed.headline.trim()
          ? parsed.headline.trim().slice(0, 42)
          : 'Styled Pairing',
      note:
        typeof parsed.note === 'string' && parsed.note.trim()
          ? parsed.note.trim().slice(0, 180)
          : 'Matched silhouette and backdrop lighting for your scene.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach AI Stylist.';
    const lower = message.toLowerCase();
    const status =
      lower.includes('429') || lower.includes('resource_exhausted')
        ? 429
        : lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')
        ? 403
        : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
