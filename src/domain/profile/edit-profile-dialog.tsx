import { type KeyboardEvent, useId, useRef, useState } from "react";

import { Pencil, Plus, Trash2 } from "lucide-react";

import { TOUCH_TARGET_32 } from "../../lib/touch-target.js";
import { useMessages } from "../../messages/messages-context.js";
import type { BadgeKit } from "../../types/domain/badges/badge-kit.js";
import type { EditProfileDialogProps } from "../../types/domain/profile/edit-profile-dialog-props.js";
import type { EditProfileFieldProps } from "../../types/domain/profile/edit-profile-field-props.js";
import type { EditProfileListItem } from "../../types/domain/profile/edit-profile-list-item.js";
import type { EditProfileSubListProps } from "../../types/domain/profile/edit-profile-sub-list-props.js";
import type { EditProfileTabOption } from "../../types/domain/profile/edit-profile-tab-option.js";
import type { EditProfileTab } from "../../types/domain/profile/edit-profile-tab.js";
import { Button } from "../../ui/button.js";
import { DateTextInput } from "../../ui/date-text-input.js";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../ui/dialog.js";
import { Input } from "../../ui/input.js";
import { Label } from "../../ui/label.js";
import { Switch } from "../../ui/switch.js";
import { Textarea } from "../../ui/textarea.js";
import { BadgeSelection } from "../badges/badge-selection.js";
import { MAX_BADGES } from "../badges/max-badges.js";

import { profileBadges } from "./profile-badges.js";
import { subListErrors } from "./sub-list-errors.js";

export function EditProfileDialog({
  profile,
  children,
  open,
  onOpenChange,
  tab,
  onTabChange,
  savePending = false,
  onSave,
  onUploadBadge,
  badgeKits,
  kitsLoading = false,
  experiences,
  education,
  certifications,
  listPending,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
}: EditProfileDialogProps) {
  const messages = useMessages().editProfileDialog;

  const [username, setUsername] = useState(profile.username);
  const [name, setName] = useState(profile.name);
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [company, setCompany] = useState(profile.company ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [birthDate, setBirthDate] = useState(profile.birthDate ?? "");
  const [availability, setAvailability] = useState(profile.availability ?? "");
  const [portfolio, setPortfolio] = useState(profile.portfolio ?? "");
  const [linksText, setLinksText] = useState((profile.externalLinks ?? []).join("\n"));
  const [skillsText, setSkillsText] = useState((profile.skills ?? []).join(", "));
  const [goalsText, setGoalsText] = useState((profile.goals ?? []).join(", "));
  const [openToWork, setOpenToWork] = useState(profile.openToWork);
  const [isMentor, setIsMentor] = useState(profile.isMentor);
  // Modo recrutador: liga o painel de banco de talentos. Desligar suspende o acesso sem apagar
  // o banco nem as inscrições.
  const [isRecruiter, setIsRecruiter] = useState(profile.isRecruiter ?? false);
  // Ranking opcional (pedido via suporte): preferencia da CONTA, salva junto com o perfil.
  const [showRanking, setShowRanking] = useState(profile.showRanking !== false);
  const [aka, setAka] = useState(profile.aka ?? "");
  const [badges, setBadges] = useState<string[]>(profileBadges(profile));
  const [usernameError, setUsernameError] = useState("");
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [badgeUploading, setBadgeUploading] = useState(false);

  // Mesmo caminho do avatar na página de perfil: sobe pelo provedor que a API indicar (S3 ou
  // ImageKit) e guarda a URL — ela vai junto no salvar do diálogo, não em um PATCH próprio.
  const handleBadgeUpload = async (file: File) => {
    setGeneralError(null);
    if (badges.length >= MAX_BADGES) {
      setGeneralError(messages.badgesFull);
      return;
    }
    setBadgeUploading(true);
    try {
      const url = await onUploadBadge(file);
      // Entra no fim da lista: a ordem é a que aparece no perfil, e a primeira acompanha o nome.
      setBadges((current) => [...current, url]);
    } catch (error) {
      // The app already turns the API refusal into words for people (wrong type, image refused):
      // hiding it behind the generic text left people guessing why a normal PNG failed.
      setGeneralError(
        error instanceof Error && error.message ? error.message : messages.imageUploadError,
      );
    } finally {
      setBadgeUploading(false);
    }
  };

  const handleSave = async () => {
    setUsernameError("");
    setGeneralError(null);
    const error = await onSave({
      username,
      name,
      headline,
      bio,
      company,
      location,
      birthDate,
      availability,
      portfolio,
      linksText,
      skillsText,
      goalsText,
      openToWork,
      isMentor,
      isRecruiter,
      showRanking,
      aka,
      badges,
    });
    if (!error) return;
    if (error.field === "username") setUsernameError(error.message);
    else setGeneralError(error.message);
  };

  const bodyRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<EditProfileTab, HTMLButtonElement | null>>>({});
  const tabsId = useId();
  // O cabeçalho tem dois jogos de botões (linha do título no desktop, linha própria no celular);
  // cada um só aparece no seu breakpoint. Os dois ficam no DOM para não depender de matchMedia.
  const titleActions = (extra: string) => (
    <>
      <Button size="sm" variant="outline" className={extra} onClick={() => onOpenChange(false)}>
        {tab === "info" ? messages.cancel : messages.close}
      </Button>

      {/* Experiências/formação/certificações têm o próprio "Salvar" por item. Manter o botão do
          perfil aqui fechava o diálogo e descartava a edição em andamento. */}
      {tab === "info" && (
        <Button size="sm" className={extra} onClick={handleSave} disabled={savePending}>
          {savePending ? messages.saving : messages.save}
        </Button>
      )}
    </>
  );

  const tabs: EditProfileTabOption[] = [
    { key: "info", label: messages.tabs.info },
    { key: "experiences", label: messages.tabs.experiences },
    { key: "education", label: messages.tabs.education },
    { key: "certifications", label: messages.tabs.certifications },
  ];

  // Trocar de aba recomeça a leitura pelo topo: o corpo é o mesmo elemento nos quatro separadores,
  // então sem isso a rolagem de "Informações" (que é a mais comprida) levava a pessoa para o meio
  // de "Educação", fora da primeira linha.
  const selectTab = (next: EditProfileTab) => {
    if (next === tab) return;
    onTabChange(next);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  // Setas trocam de aba e levam o foco junto (padrão de tablist); Home/End vão para as pontas.
  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, key: EditProfileTab) => {
    const index = tabs.findIndex((option) => option.key === key);
    const last = tabs.length - 1;
    const target =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    const next = tabs[target];
    selectTab(next.key);
    tabRefs.current[next.key]?.focus();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}

      {/* O diálogo é uma coluna flex presa na altura máxima: o cabeçalho e as abas têm altura
          própria (`shrink-0`) e só o corpo, `min-h-0 flex-1`, rola. Antes o DialogContent era um
          grid de uma linha `auto` e o corpo, com `overflow-y-auto` mas sem altura limitada, crescia
          até o conteúdo inteiro: nada rolava e o resto do formulário ficava cortado pelo
          `overflow-hidden` do diálogo. */}
      <DialogContent
        hideClose
        className="top-0 flex max-h-[100dvh] max-w-2xl translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:top-[50%] sm:max-h-[90dvh] sm:translate-y-[-50%]"
      >
        <DialogHeader className="flex shrink-0 flex-col gap-2 space-y-0 border-b border-border-soft bg-surface-card px-6 pb-4 pt-6 sm:items-stretch">
          {/* O X padrão do DialogContent sai de cena: no celular ele ficava em cima do "Salvar",
              no canto direito do cabeçalho. Fechar é "Cancelar/Fechar" ao lado do título no
              desktop e, no celular, a linha própria de botões logo abaixo das abas. */}
          <div className="flex items-center justify-between gap-3 sm:pr-6">
            <DialogTitle className="min-w-0 truncate text-lg font-normal text-text-strong">
              {messages.title}
            </DialogTitle>

            <div className="hidden shrink-0 items-center gap-2 sm:flex">{titleActions("")}</div>
          </div>

          {/* O erro do "Salvar" vem embaixo do título, com a largura toda. Antes ele dividia a
              linha com os dois botões em `max-w-[60%]`, e no celular a mensagem quebrava em
              três linhas ao lado de "Cancelar/Salvar". */}
          {generalError && (
            <p className="text-xs font-normal text-destructive" role="alert">
              {generalError}
            </p>
          )}

          {/* No celular as quatro abas não cabem numa linha: antes a tira rolava na horizontal e
              "Certificações" ficava escondida (nem a letra C aparecia inteira). Agora a barra
              quebra em duas linhas, com todas as abas à vista em qualquer largura. Cada aba é um
              tab de verdade (setas, Home e End trocam, foco visível) e aponta para o corpo. */}
          <div
            role="tablist"
            aria-label={messages.tabsLabel}
            className="mt-2 flex flex-wrap gap-1 text-sm"
          >
            {tabs.map((t) => (
              <button
                key={t.key}
                ref={(node) => {
                  tabRefs.current[t.key] = node;
                }}
                id={`${tabsId}-${t.key}`}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                aria-controls={`${tabsId}-panel`}
                tabIndex={tab === t.key ? 0 : -1}
                onClick={() => selectTab(t.key)}
                onKeyDown={(event) => handleTabKey(event, t.key)}
                className={`min-h-11 shrink-0 rounded-full px-3.5 text-xs font-normal transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:min-h-8 ${
                  tab === t.key
                    ? "bg-surface-2 text-primary"
                    : "text-text-subtle hover:bg-surface-3 hover:text-text-strong"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* No celular os mesmos botões do cabeçalho descem para uma linha própria: "Editar
              perfil" + Cancelar + Salvar numa linha só não cabem em 390px, e o título ficava
              espremido entre os dois botões. "Salvar" à direita é onde o polegar o procura. */}
          <div className="flex gap-2 sm:hidden">{titleActions("min-h-11 flex-1")}</div>
        </DialogHeader>

        <div
          ref={bodyRef}
          id={`${tabsId}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-${tab}`}
          tabIndex={0}
          className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain scrollbar-on-hover px-6 pb-6 pt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        >
          {tab === "info" && (
            <div className="space-y-5">
              <Field label={messages.fields.name}>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={160}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.username} error={usernameError}>
                <Input
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameError("");
                  }}
                  placeholder={messages.placeholders.username}
                  maxLength={80}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.aka}>
                <Input
                  value={aka}
                  onChange={(e) => setAka(e.target.value)}
                  placeholder={messages.placeholders.aka}
                  maxLength={60}
                  className="h-10 border-border-soft bg-surface-1"
                />

                <p className="text-xs font-normal text-text-subtle">{messages.akaHint}</p>
              </Field>

              <Field label={messages.fields.badges}>
                <BadgeSelection
                  badges={badges}
                  onAddBadge={(file) => void handleBadgeUpload(file)}
                  onRemoveBadge={(url) =>
                    setBadges((current) => current.filter((item) => item !== url))
                  }
                  badgeKits={badgeKits}
                  // Nada é salvo na hora aqui: usar um kit só preenche o formulário, que aplica
                  // tudo no "Salvar" junto com o resto do perfil.
                  onApplyBadgeKit={(kit: BadgeKit) => {
                    setGeneralError(null);
                    setBadges(kit.badges);
                  }}
                  uploading={badgeUploading}
                  kitsLoading={kitsLoading}
                />
              </Field>

              <Field label={messages.fields.headline}>
                <Input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={messages.placeholders.headline}
                  maxLength={180}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.bio}>
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  maxLength={1024}
                  className="border-border-soft bg-surface-1"
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={messages.fields.company}>
                  <Input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    maxLength={160}
                    className="h-10 border-border-soft bg-surface-1"
                  />
                </Field>

                <Field label={messages.fields.location}>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    maxLength={160}
                    className="h-10 border-border-soft bg-surface-1"
                  />
                </Field>

                <Field label={messages.fields.birthDate}>
                  <DateTextInput
                    autoComplete="bday"
                    value={birthDate}
                    onValueChange={setBirthDate}
                    max={new Date().toISOString().slice(0, 10)}
                    className="h-10 border-border-soft bg-surface-1"
                  />
                </Field>
              </div>

              <Field label={messages.fields.availability}>
                <Input
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  placeholder={messages.placeholders.availability}
                  maxLength={160}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.portfolio}>
                <Input
                  value={portfolio}
                  onChange={(e) => setPortfolio(e.target.value)}
                  placeholder={messages.placeholders.portfolio}
                  maxLength={500}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.externalLinks}>
                <Textarea
                  value={linksText}
                  onChange={(e) => setLinksText(e.target.value)}
                  rows={3}
                  maxLength={500}
                  className="border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.skills}>
                {/* 1600 caracteres: espaço para listar habilidades separadas por vírgula ou escrever
                    uma frase inteira — o servidor aceita o mesmo teto. */}
                <Input
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  maxLength={1600}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              <Field label={messages.fields.goals}>
                <Input
                  value={goalsText}
                  onChange={(e) => setGoalsText(e.target.value)}
                  maxLength={1600}
                  className="h-10 border-border-soft bg-surface-1"
                />
              </Field>

              {/* Os quatro na mesma linha, que quebra quando não cabe: no celular "Sou recrutador" vai
                  para o fim e ocupa a linha inteira, logo abaixo do ranking; no desktop fica no fim da
                  linha, como sempre esteve. */}
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <label className="flex items-center gap-3 text-sm font-normal text-text-strong">
                  <Switch checked={openToWork} onCheckedChange={setOpenToWork} />

                  <>{messages.openToWork}</>
                </label>

                <label className="flex items-center gap-3 text-sm font-normal text-text-strong">
                  <Switch checked={isMentor} onCheckedChange={setIsMentor} />

                  <>{messages.mentorAvailable}</>
                </label>

                <label className="order-first flex items-start gap-3 text-sm font-normal text-text-strong md:order-none">
                  <Switch checked={showRanking} onCheckedChange={setShowRanking} />

                  <span>
                    <span className="block">{messages.showRanking}</span>

                    <span className="block text-xs font-normal text-text-subtle">
                      {messages.showRankingHint}
                    </span>
                  </span>
                </label>

                <label className="order-last flex flex-1 basis-full items-start gap-3 text-sm font-normal text-text-strong md:order-none md:basis-auto">
                  <Switch checked={isRecruiter} onCheckedChange={setIsRecruiter} />

                  <>{messages.recruiterMode}</>
                </label>
              </div>
            </div>
          )}

          {tab === "experiences" && (
            <SubList
              items={experiences}
              fields={[
                { key: "title", label: messages.experienceFields.title, required: true },
                {
                  key: "company",
                  label: messages.experienceFields.company,
                  required: true,
                },
                { key: "location", label: messages.experienceFields.location },
                {
                  key: "description",
                  label: messages.experienceFields.description,
                  multiline: true,
                },
                {
                  key: "startDate",
                  label: messages.experienceFields.startDate,
                  type: "date",
                },
                {
                  key: "endDate",
                  label: messages.experienceFields.endDate,
                  type: "date",
                },
              ]}
              currentlyHereKey="currentlyHere"
              pending={listPending.experiences}
              onCreate={(data) => onCreateItem("experiences", data)}
              onUpdate={(id, data) => onUpdateItem("experiences", id, data)}
              onDelete={(id) => onDeleteItem("experiences", id)}
              emptyMessage={messages.emptyExperience}
              newItem={{
                title: "",
                company: "",
                location: "",
                description: "",
                startDate: "",
                endDate: "",
              }}
            />
          )}

          {tab === "education" && (
            <SubList
              items={education}
              fields={[
                { key: "school", label: messages.educationFields.school, required: true },
                { key: "degree", label: messages.educationFields.degree, required: true },
                { key: "field", label: messages.educationFields.field },
                {
                  key: "description",
                  label: messages.educationFields.description,
                  multiline: true,
                },
                {
                  key: "startDate",
                  label: messages.educationFields.startDate,
                  type: "date",
                },
                { key: "endDate", label: messages.educationFields.endDate, type: "date" },
              ]}
              currentlyHereKey="currentlyHere"
              pending={listPending.education}
              onCreate={(data) => onCreateItem("education", data)}
              onUpdate={(id, data) => onUpdateItem("education", id, data)}
              onDelete={(id) => onDeleteItem("education", id)}
              emptyMessage={messages.emptyEducation}
              newItem={{
                school: "",
                degree: "",
                field: "",
                description: "",
                startDate: "",
                endDate: "",
              }}
            />
          )}

          {tab === "certifications" && (
            <SubList
              items={certifications}
              fields={[
                { key: "name", label: messages.certificationFields.name, required: true },
                {
                  key: "issuer",
                  label: messages.certificationFields.issuer,
                  required: true,
                },
                {
                  key: "description",
                  label: messages.certificationFields.description,
                  multiline: true,
                },
                {
                  key: "issueDate",
                  label: messages.certificationFields.issueDate,
                  type: "date",
                },
                {
                  key: "expirationDate",
                  label: messages.certificationFields.expirationDate,
                  type: "date",
                },
                {
                  key: "credentialUrl",
                  label: messages.certificationFields.credentialUrl,
                },
              ]}
              pending={listPending.certifications}
              onCreate={(data) => onCreateItem("certifications", data)}
              onUpdate={(id, data) => onUpdateItem("certifications", id, data)}
              onDelete={(id) => onDeleteItem("certifications", id)}
              emptyMessage={messages.emptyCertification}
              newItem={{
                name: "",
                issuer: "",
                description: "",
                issueDate: "",
                expirationDate: "",
                credentialUrl: "",
              }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, error, children }: EditProfileFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-normal text-text-subtle">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function SubList({
  items,
  fields,
  currentlyHereKey,
  pending,
  onCreate,
  onUpdate,
  onDelete,
  emptyMessage,
  newItem,
}: EditProfileSubListProps) {
  const messages = useMessages().editProfileDialog;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ ...newItem });
  const [currentlyHere, setCurrentlyHere] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const resetMessages = () => {
    setErrors({});
    setSubmitError(null);
  };

  const startEdit = (item: EditProfileListItem) => {
    resetMessages();
    setEditingId(item.id);
    const values: Record<string, string> = {};
    for (const f of fields) {
      values[f.key] = String((item as Record<string, unknown>)[f.key] ?? "");
    }
    setForm(values);
    if (currentlyHereKey) {
      setCurrentlyHere(Boolean((item as Record<string, unknown>)[currentlyHereKey]));
    }
  };

  const handleSubmit = async () => {
    // A data impossível só aparece no `validity` do campo: o `value` continua "" e o React não
    // dispara onChange (vazio para vazio), então a checagem lê o DOM na hora de salvar.
    const dateInputs = formRef.current?.querySelectorAll<HTMLInputElement>("input[type=date]");
    const invalidDates = new Set(
      [...(dateInputs ?? [])].filter((input) => input.validity.badInput).map((input) => input.name),
    );
    const found = subListErrors(
      { fields, form, invalidDates, currentlyHere: currentlyHereKey ? currentlyHere : undefined },
      messages,
    );
    setErrors(found);
    setSubmitError(null);
    if (Object.keys(found).length > 0) return;

    // Sem `currentlyHere` no corpo: o backend não lê o campo e deriva "atual" de `endDate == null`.
    const data: Record<string, unknown> = { ...form };
    if (currentlyHereKey && currentlyHere) data.endDate = null;
    try {
      if (editingId && editingId !== "__new__") {
        await onUpdate(editingId, data);
      } else {
        await onCreate(data);
      }
    } catch (err) {
      // O formulário só fecha quando salvou: o erro da API aparece nele.
      setSubmitError(err instanceof Error && err.message ? err.message : messages.unexpectedError);
      return;
    }
    setEditingId(null);
    setForm({ ...newItem });
    setCurrentlyHere(false);
  };

  const showForm = editingId !== null;

  return (
    <div className="space-y-4">
      {showForm ? (
        <div ref={formRef} className="space-y-3 rounded-xl border border-border-soft p-4">
          {fields.map((f) => (
            <Field key={f.key} label={f.label} error={errors[f.key]}>
              {f.multiline ? (
                <Textarea
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  rows={2}
                  // Sem `h-10`: a altura fixa brigava com o `min-h-[60px]` do primitivo, então
                  // o campo ficava com 60px de qualquer jeito. As `rows` é que mandam.
                  className="border-border-soft bg-surface-1"
                />
              ) : (
                <Input
                  name={f.key}
                  type={f.type ?? "text"}
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  aria-invalid={Boolean(errors[f.key])}
                  className="h-10 border-border-soft bg-surface-1"
                />
              )}
            </Field>
          ))}
          {currentlyHereKey && (
            <label className="flex items-center gap-2 text-sm font-normal text-text-strong">
              <Switch checked={currentlyHere} onCheckedChange={setCurrentlyHere} />

              <>{messages.currentlyHere}</>
            </label>
          )}
          {submitError && (
            <p role="alert" className="text-xs text-destructive">
              {submitError}
            </p>
          )}
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSubmit} disabled={pending}>
              {pending ? messages.saving : messages.save}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                resetMessages();
                setEditingId(null);
                setForm({ ...newItem });
                setCurrentlyHere(false);
              }}
            >
              {messages.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm font-normal text-text-subtle">{emptyMessage}</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="rounded-xl border border-border-soft p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-sm font-normal">
                    <p className="break-words text-text-strong">
                      {String((item as Record<string, unknown>)[fields[0].key] ?? "")}
                    </p>

                    <p className="break-words text-text-subtle">
                      {String((item as Record<string, unknown>)[fields[1]?.key] ?? "")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(item)}
                      aria-label={messages.edit}
                      title={messages.edit}
                      className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-surface-2 ${TOUCH_TARGET_32}`}
                    >
                      <Pencil className="h-4 w-4 text-text-subtle" />
                    </button>

                    <button
                      onClick={() => onDelete(item.id)}
                      aria-label={messages.remove}
                      title={messages.remove}
                      className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-surface-2 hover:text-destructive ${TOUCH_TARGET_32}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
          <Button
            size="sm"
            variant="outline"
            className="w-full gap-1.5"
            onClick={() => {
              resetMessages();
              setEditingId("__new__");
              setForm({ ...newItem });
              setCurrentlyHere(false);
            }}
          >
            <Plus className="h-4 w-4" />

            <>{messages.add}</>
          </Button>
        </>
      )}
    </div>
  );
}
