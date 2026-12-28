# Community project views: verification evidence

Origin: Rede-ENois/enois-frontend#1522.

## Storybook views

- `Domain/CommunityProjects` — `Featured`, `FeaturedDark`, `FeaturedWithoutCover`,
  `FeaturedLoading`, `FeaturedError`, `FeaturedLongText` and `OwnerActions`/`OwnerActionsDark`.
- `Domain/Profile` — `ProjectFormCover` and the `Dialogs` story with the cover-enabled
  `ProjectFormDialog`.

Each view was rendered in Storybook, measured in Chromium at true 390px and 1280px
viewports (`Emulation.setDeviceMetricsOverride`) in light and dark themes. None of the
captures showed horizontal overflow (`scrollWidth === innerWidth`). Fixtures use
synthetic project data and a data-URI SVG cover only.

### Featured card, mobile

![Featured card at 390px in light mode](featured-390-light.png)
![Featured card at 390px in dark mode](featured-390-dark.png)

### Featured card, desktop

![Featured card at 1280px in light mode](featured-1280-light.png)
![Featured card at 1280px in dark mode](featured-1280-dark.png)

### Featured card states

No cover uses the primary gradient; long text clamps title/summary and truncates the
author and category without widening the rail; loading uses an accessible status
skeleton; error shows short copy with an optional retry button.

![Featured card without cover](featured-no-cover-390-light.png)
![Featured card with long text](featured-long-text-390-light.png)
![Featured card loading](featured-loading-390-light.png)
![Featured card error](featured-error-390-light.png)

The `FeaturedEmpty` story renders `null`: with no eligible project the card does not
appear in the feed rail.

### Owner actions

![Owner actions at 390px in light mode](owner-actions-390-light.png)
![Owner actions at 1280px in dark mode](owner-actions-1280-dark.png)

### Cover upload in the project form

The form shows the cover preview, a labelled remove button, an upload button with
pending copy, and keeps the optional cover URL field below. Save is disabled while
uploading. Upload failures (`null`/rejection) keep the previous cover and let the user
retry; closing or reopening the dialog discards a stale upload response.

![Project form cover at 390px in light mode](project-form-cover-390-light.png)
![Project form cover at 390px in dark mode](project-form-cover-390-dark.png)
![Project form cover at 1280px in dark mode](project-form-cover-1280-dark.png)

## Contrast

Computed from the real light and dark theme tokens in `styles.css` and asserted in
`src/community-projects-contrast.test.ts` (WCAG AA, minimum 4.5:1):

| Pair                                 | Light   | Dark    |
| ------------------------------------ | ------- | ------- |
| `text-strong` on `surface-card`      | 17.57:1 | 14.95:1 |
| `text-subtle` on `surface-card`      | 7.52:1  | 8.08:1  |
| `primary` on `surface-card`          | 5.57:1  | 6.28:1  |
| `primary-text` on `primary-soft`     | 5.96:1  | 5.80:1  |
| `destructive` on `surface-card`      | 7.14:1  | 6.98:1  |
| `destructive-foreground` on `destructive` | 6.94:1 | 7.45:1 |

## Accessibility

- Featured card loading exposes `role="status"` with the `loading` message; error copy
  is plain text and retry is a real button when `onRetry` is supplied.
- Cover images are decorative (`alt=""`) because the project title is adjacent; a
  broken image falls back to the gradient.
- Owner actions are native buttons with icons hidden from assistive tech; the delete
  button uses destructive text color (6.98:1 dark / 7.14:1 light on the card).
- Cover upload and removal are labelled buttons (`uploadCover` / `removeCover`);
  the hidden file input is triggered through the visible upload button.

## Consumer validation and limits

The packed tarball (`npm pack`) was installed into the `enois-frontend` worktree for
this issue to check the front integration: painel link, owner edit/delete on the
detail page, cover upload through the media pipeline, and the desktop feed featured
card. The card renders its skeleton while loading, its discreet error with retry on
failure, nothing when there is no eligible project, and is not queried at all when
the module is disabled, lite mode is on, the viewport is mobile or there is no
session. Front lint, typecheck, tests and build results are recorded in the front PR
for Rede-ENois/enois-frontend#1522.

The screenshots are Storybook evidence, not full-app captures. They do not include
real accounts or user data.

The tarball contains unpublished feature code on the `0.54.4` base. It is not a
published release: a maintainer must publish the coordinated design-system version
before the frontend dependency bump and clean-install integration can be approved.
