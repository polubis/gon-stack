// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { MCP_TOOLS } from '../tools';

/** Sharing is a browser-only feature: the MCP server must never offer it. */
describe('MCP server and shared links', () => {
  it('offers no tool that lists, creates, changes, opens or deletes a share link', () => {
    const names = MCP_TOOLS.map((tool) => tool.name);

    expect(names.filter((name) => /share|link|udostep/i.test(name))).toEqual(
      [],
    );
  });

  it('describes no tool as touching share links or their passwords', () => {
    const text = JSON.stringify(
      MCP_TOOLS.map((tool) => [tool.name, tool.description]),
    );

    expect(text).not.toMatch(/share[_ ]link|knowledge_share|password_hash/i);
  });
});
