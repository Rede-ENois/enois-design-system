// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { SupportTicketData } from "../../types/domain/moderation/support-ticket-data.js";

import { SupportTicketsSection } from "./support-tickets-section.js";

function ticket(overrides: Partial<SupportTicketData> = {}): SupportTicketData {
  return {
    id: "t1",
    category: "ACCOUNT",
    status: "OPEN",
    subject: "Não consigo trocar o e-mail",
    message: "Quando salvo, o app volta para o login.",
    contactEmail: "***",
    imageUrl: null,
    adminReply: null,
    githubIssueNumber: null,
    githubIssueUrl: null,
    createdAtLabel: "18/10/2026, 10:30",
    repliedAtLabel: null,
    ...overrides,
  };
}

function render(tickets: SupportTicketData[]): string {
  return renderToStaticMarkup(
    <SupportTicketsSection
      history={false}
      locked={false}
      categories={["ACCOUNT"]}
      category={undefined}
      onCategoryChange={() => {}}
      statusFilters={["ALL", "OPEN"]}
      status="ALL"
      onStatusChange={() => {}}
      loading={false}
      tickets={tickets}
      onStart={() => {}}
      onResolve={() => {}}
      onReopen={() => {}}
      renderThread={() => null}
      renderReply={() => null}
    />,
  );
}

describe("SupportTicketsSection", () => {
  it("links the account handle to the profile and keeps the e-mail masked", () => {
    const html = render([
      ticket({ accountUsername: "ana", accountName: "Ana Souza", accountHref: "/perfil/ana" }),
    ]);
    expect(html).toContain('href="/perfil/ana"');
    expect(html).toContain("@ana");
    expect(html).toContain("Ana Souza");
    expect(html).toContain("Conta");
    expect(html).toContain("***");
  });

  it("shows the handle without a link when the app gives no href", () => {
    const html = render([ticket({ accountUsername: "ana", accountHref: null })]);
    expect(html).toContain("@ana");
    expect(html).not.toContain('href="/perfil/ana"');
    expect(html).not.toContain('href="javascript:');
  });

  it("drops an unsafe href and omits the account row when the ticket has no account", () => {
    const unsafe = render([ticket({ accountUsername: "ana", accountHref: "javascript:alert(1)" })]);
    expect(unsafe).toContain("@ana");
    expect(unsafe).not.toContain("javascript:");

    const anonymous = render([ticket()]);
    expect(anonymous).not.toContain("Conta</span>");
    expect(anonymous).not.toContain(">@");
  });
});
