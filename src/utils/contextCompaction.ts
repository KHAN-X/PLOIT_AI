export type ContextWindowMessage = {
  role: string;
  content?: unknown;
  tool_calls?: unknown[];
};

export type ContextCompactionResult<T extends ContextWindowMessage> = {
  messages: T[];
  originalTokenCount: number;
  finalTokenCount: number;
  compacted: boolean;
  summarizedMessages: number;
};

function textOf(message: ContextWindowMessage): string {
  if (typeof message.content === 'string') {
    return message.content;
  }
  if (Array.isArray(message.content)) {
    return message.content
      .map(part =>
        part && typeof part === 'object' && 'text' in part
          ? String((part as {text?: unknown}).text ?? '')
          : '',
      )
      .filter(Boolean)
      .join(' ');
  }
  return '';
}

function makeExtractiveSummary(
  messages: ContextWindowMessage[],
  maxChars: number,
): string {
  const excerpts = messages
    .map(message => {
      const text = textOf(message).replace(/\s+/g, ' ').trim();
      if (!text) {
        return '';
      }
      const role = message.role === 'user' ? 'User' : 'Assistant';
      const excerpt = text.length > 100 ? `${text.slice(0, 97)}...` : text;
      return `${role}: ${excerpt}`;
    })
    .filter(Boolean);

  // Keep the most recent excerpts from the removed portion. The original
  // transcript remains persisted and visible; this is only a prompt-side note.
  let summary = excerpts.slice(-4).join('\n');
  if (summary.length > maxChars) {
    summary = summary.slice(-maxChars);
  }
  return summary;
}

/**
 * Keeps the system prefix and newest complete user-turn groups in the model
 * prompt. Older groups are represented by a bounded extractive note. Message
 * rows in the database are never deleted or modified.
 */
export async function compactMessagesForContext<T extends ContextWindowMessage>(
  input: T[],
  contextLimit: number,
  formatAndCount: (messages: T[]) => Promise<number>,
): Promise<ContextCompactionResult<T>> {
  const targetTokens = Math.max(256, Math.floor(contextLimit * 0.72));
  const systemCount = input.findIndex(message => message.role !== 'system');
  const prefixCount = systemCount === -1 ? input.length : systemCount;
  const systemPrefix = input.slice(0, prefixCount);
  const conversation = input.slice(prefixCount);

  const groups: T[][] = [];
  for (const message of conversation) {
    if (message.role === 'user' || groups.length === 0) {
      groups.push([message]);
    } else {
      groups[groups.length - 1].push(message);
    }
  }

  const originalTokenCount = await formatAndCount(input);
  if (originalTokenCount <= targetTokens || groups.length <= 1) {
    return {
      messages: input,
      originalTokenCount,
      finalTokenCount: originalTokenCount,
      compacted: false,
      summarizedMessages: 0,
    };
  }

  let keptGroups = groups.slice();
  let summarizedMessages = 0;
  let candidate = input;
  let finalTokenCount = originalTokenCount;

  while (keptGroups.length > 1) {
    const removed = groups
      .slice(0, groups.length - keptGroups.length + 1)
      .flat();
    keptGroups = keptGroups.slice(1);
    summarizedMessages = removed.length;

    const summary = makeExtractiveSummary(
      removed,
      Math.max(120, Math.floor(contextLimit * 0.2)),
    );
    const summaryMessage = {
      role: 'system',
      content:
        'Earlier conversation notes (extracts; original messages remain in chat history):\n' +
        summary,
    } as unknown as T;
    candidate = [...systemPrefix, summaryMessage, ...keptGroups.flat()];
    finalTokenCount = await formatAndCount(candidate);
    if (finalTokenCount <= targetTokens) {
      break;
    }
  }

  // If the current user turn plus required system/tool prompts alone exceed
  // the target, do not silently truncate the user's current message.
  if (finalTokenCount > contextLimit) {
    return {
      messages: input,
      originalTokenCount,
      finalTokenCount: originalTokenCount,
      compacted: false,
      summarizedMessages: 0,
    };
  }

  return {
    messages: candidate,
    originalTokenCount,
    finalTokenCount,
    compacted: summarizedMessages > 0,
    summarizedMessages,
  };
}
