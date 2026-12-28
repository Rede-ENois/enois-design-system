// @vitest-environment jsdom
import { act } from "react";

import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { defaultMessages } from "../../messages/default-messages.js";
import type { ProjectOwnerActionsProps } from "../../types/domain/community-projects/project-owner-actions-props.js";

import { ProjectOwnerActions } from "./project-owner-actions.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);

afterEach(() => act(() => root.render(null)));

const messages = defaultMessages.projectOwnerActions;

function render(props: Partial<ProjectOwnerActionsProps> = {}) {
  act(() =>
    root.render(
      <ProjectOwnerActions onEdit={() => undefined} onDelete={() => undefined} {...props} />,
    ),
  );
}

const button = (label: string) =>
  [...container.querySelectorAll<HTMLButtonElement>("button")].find(
    (item) => item.textContent?.trim() === label,
  );

describe("ProjectOwnerActions", () => {
  it("shows the owner copy and triggers edit and delete", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render({ onEdit, onDelete });

    expect(container.querySelector("h2")?.textContent).toBe(messages.title);
    expect(container.textContent).toContain(messages.hint);

    const edit = button(messages.edit)!;
    const remove = button(messages.remove)!;
    expect(edit.type).toBe("button");
    expect(remove.type).toBe("button");

    act(() => edit.click());
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).not.toHaveBeenCalled();

    act(() => remove.click());
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it("keeps the destructive treatment on the remove action only", () => {
    render();

    expect(button(messages.edit)?.className).not.toContain("text-destructive");
    expect(button(messages.remove)?.className).toContain("text-destructive");
  });
});
