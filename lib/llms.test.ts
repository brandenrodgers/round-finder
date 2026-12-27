import { test } from "node:test";
import assert from "node:assert/strict";
import { liveHandlers, manualHandlers } from "./courses.ts";
import { buildLlmsTxt } from "./llms.ts";
import { SITE_URL } from "./site.ts";

test("llms.txt lists every course, with live courses linked to their own page", () => {
  const text = buildLlmsTxt();
  assert.ok(text.startsWith("# Round Finder\n\n> "));
  liveHandlers.forEach((course) => {
    assert.ok(text.includes(`- [${course.name}](${SITE_URL}/tee-times/${course.id}): `), course.id);
  });
  manualHandlers.forEach((course) => {
    assert.ok(text.includes(`- [${course.name}](${course.bookLink}): `), course.id);
  });
});

test("llms.txt links survive as markdown", () => {
  // A bracket in a name or a parenthesis in a link would end the link early.
  [...liveHandlers, ...manualHandlers].forEach((course) => {
    assert.doesNotMatch(course.name, /[[\]]/, `${course.id} name`);
    assert.doesNotMatch(course.bookLink, /[()\s]/, `${course.id} bookLink`);
  });
});
