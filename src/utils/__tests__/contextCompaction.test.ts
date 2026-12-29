import {
  compactMessagesForContext,
  type ContextWindowMessage,
} from '../contextCompaction';

type TestMessage = ContextWindowMessage & {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: unknown[];
};

const countCharacters = async (messages: TestMessage[]) =>
  messages.reduce(
    (total, message) => total + message.content.length + message.role.length,
    0,
  );

describe('compactMessagesForContext', () => {
  it('keeps the full prompt when it fits the target budget', async () => {
    const messages: TestMessage[] = [
      {role: 'system', content: 'You are PLOIT.'},
      {role: 'user', content: 'Hi'},
      {role: 'assistant', content: 'Hello'},
    ];

    const result = await compactMessagesForContext(
      messages,
      2048,
      countCharacters,
    );

    expect(result.compacted).toBe(false);
    expect(result.messages).toEqual(messages);
    expect(result.summarizedMessages).toBe(0);
  });

  it('preserves system instructions and recent turns while compacting older turns', async () => {
    const messages: TestMessage[] = [
      {role: 'system', content: 'Keep this instruction.'},
      {role: 'user', content: 'old question '.repeat(20)},
      {role: 'assistant', content: 'old answer '.repeat(20)},
      {role: 'user', content: 'middle question '.repeat(20)},
      {role: 'assistant', content: 'middle answer '.repeat(20)},
      {role: 'user', content: 'latest question'},
      {role: 'assistant', content: 'latest answer'},
    ];

    const result = await compactMessagesForContext(
      messages,
      300,
      countCharacters,
    );

    expect(result.compacted).toBe(true);
    expect(result.messages[0]).toEqual(messages[0]);
    expect(result.messages[result.messages.length - 2]).toEqual(messages[5]);
    expect(result.messages[result.messages.length - 1]).toEqual(messages[6]);
    expect(
      result.messages.some(message =>
        message.content.includes('Earlier conversation notes'),
      ),
    ).toBe(true);
    expect(messages[1].content).toContain('old question');
    expect(result.summarizedMessages).toBeGreaterThan(0);
  });

  it('does not compact when the current turn alone cannot fit', async () => {
    const messages: TestMessage[] = [
      {role: 'system', content: 'System'},
      {role: 'user', content: 'A very large current request '.repeat(30)},
    ];

    const result = await compactMessagesForContext(
      messages,
      80,
      countCharacters,
    );

    expect(result.compacted).toBe(false);
    expect(result.messages).toEqual(messages);
  });

  it('keeps tool calls and their tool responses together within a turn group', async () => {
    const toolCall = {
      id: 'call-1',
      function: {name: 'lookup', arguments: '{}'},
    };
    const messages: TestMessage[] = [
      {role: 'system', content: 'System'},
      {role: 'user', content: 'Old request '.repeat(20)},
      {role: 'assistant', content: '', tool_calls: [toolCall]},
      {role: 'tool', content: 'Tool result '.repeat(20)},
      {role: 'user', content: 'New request'},
      {role: 'assistant', content: 'New answer'},
    ];

    const result = await compactMessagesForContext(
      messages,
      300,
      countCharacters,
    );

    const remainingCall = result.messages.find(message => message.tool_calls);
    const remainingTool = result.messages.find(
      message => message.role === 'tool',
    );
    expect(Boolean(remainingCall)).toBe(Boolean(remainingTool));
  });
});
