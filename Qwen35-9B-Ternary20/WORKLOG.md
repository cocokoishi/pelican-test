# Work log

## 2026-12-24 — scene foundation

- Set the project goal and the required 2026-12-25 09:02 UTC completion checkpoint.
- Built the page frame, postcard typography, responsive layout, and accessible ride controls.
- Created the first complete procedural scene: a helmeted pelican postal pilot, a detailed bicycle, floating boardwalk, carved cliff islands, lighthouse, route arch, birds, kites, sky, and moving water.
- Added OrbitControls, pedal and wheel motion, speed control, three color-of-day moods, and reduced-motion behavior.
- Opened the page in local Chromium and reviewed the first rendered composition; adjusted the mobile minimum height and positioned the shader sun inside the visible field of view.
- Added a soft procedural sun, saved a desktop preview image, and reframed the cyclist and delivery card for portrait screens.
- Made changes between the three tides glide across the sky and harbor instead of snapping.

## 2026-12-24 09:34 UTC — delivery checkpoint

- Confirmed JavaScript syntax with Node and checked the patch for whitespace errors.
- Reviewed local Chromium renders at desktop and portrait sizes.
- Pushed the scene and polish milestones to the repository's main branch.

## 2026-12-24 09:48 UTC — follow-up iteration

- Made procedural details deterministic so the world composition is repeatable between visits.
- Added a slow lighthouse sweep across the route.
- Added screen-reader pace announcements to the ride-speed control.

## 2026-12-24 09:52 UTC — resilience and control

- Added a keyboard camera reset and exposed the canvas to keyboard focus.
- Added a clear WebGL error message and a network-loading fallback for the external Three.js modules.

## 2026-12-24 09:56 UTC — render review

- Reviewed fresh desktop renders with WebGL enabled and disabled.
- Narrowed the lighthouse beam after the first render showed an oversized diagonal flare.
- Kept the specific WebGL message visible when the generic module-loading timer runs.
- Refreshed the checked-in desktop preview image.

## 2026-12-24 09:57 UTC — moving delivery

- Added a small stamped envelope that follows the floating route, billows in the breeze, and carries its own warm glimmer.
- Added front and rear sprockets and a visible chain to complete the bicycle drivetrain.

## 2026-12-24 10:05 UTC — camera and continuity

- Added a slow camera drift mode that yields back to the viewer as soon as they drag or zoom.
- Added a keyboard shortcut for drift and kept the camera reset available at any time.
- The first scheduled self-review could not see the local checkout and auto-paused. Re-enabled the hourly task with a public-repository clone fallback and kept the exact-deadline pass scheduled.

## 2026-12-24 10:06 UTC — vehicle and view polish

- Completed the bicycle drivetrain with a front ring, rear sprocket, and visible chain.
- Added a moving postal envelope to the route and a slow camera-drift mode with manual takeover.
- Reviewed desktop and portrait renders and refreshed the checked-in preview.

## 2026-12-24 10:08 UTC — live route status

- Connected the flying envelope's position to an accessible, live delivery meter on the postcard.
- Compared fresh desktop and mobile renders; the card stays clear of the bicycle in both layouts.

## 2026-12-24 10:10 UTC — interactive water

- Added click and tap ripples on unobstructed water, with pointer-drag detection so looking around does not cast accidental ripples.
- Reviewed the new prompt in a fresh desktop render and refreshed the project preview.

## 2026-12-24 10:14 UTC — keepsake export

- Added a responsive save-view control that downloads the current 3D camera view as a PNG.

## 2026-12-24 10:18 UTC — frame-cost pass

- Reduced water mesh density and moved the normal recalculation to every other frame after a software-WebGL interaction probe reported GPU pressure.
- Trimmed the atmospheric particle field slightly while preserving the visible route and harbor composition.
- Capped high-DPI rendering at 1.5× and lowered the shadow map to 1536px to reduce software-renderer pressure.

## 2026-12-24 10:23 UTC — responsive review

- Re-rendered the revised scene at desktop and portrait sizes after the frame-cost changes.
- Confirmed the save control, route meter, and sea-ripple hint fit the revised header and footer; refreshed the preview.

## 2026-12-24 10:24 UTC — moving drivetrain

- Added front and rear sprockets and a visible chain around the drive.
- Tried animating individual chain links, then removed the expensive per-link curve loop after the headless renderer stalled; the pedals and wheels remain synchronized.

## 2026-12-24 10:30 UTC — render recovery

- Captured a fresh desktop render after removing the per-link loop; the visible drivetrain and full scene now render again without browser console errors.
- Refreshed the checked-in preview.

## 2026-12-24 10:31 UTC — interaction review

- Used a local browser session to exercise tide switching, camera drift, scene export, and the water click. The tide label changed, drift reported pressed, a PNG data URL was produced, and the water click showed its response toast.

## 2026-12-24 10:33 UTC — identity polish

- Added a small original pelican favicon to complete the browser tab identity.

## 2026-12-24 10:34 UTC — short-screen fit

- Capped the scene's minimum height to the available viewport so short desktop windows keep the lower controls visible.
- Reviewed a 1440×500 render and confirmed the title, postcard, and playback controls remain in view.

## 2026-12-24 10:36 UTC — keyboard clarity

- Added visible focus rings for keyboard users across the logo, scene canvas, and interactive controls.

## 2026-12-24 10:38 UTC — narrow phone composition

- A 320px render exposed wrapped header labels and crowding around the rider. Added a compact header/card treatment and a separate narrow-screen camera frame.
- Re-reviewed at 320px and 390px; header controls now stay on one line and the rider remains distinct from the story controls.

## 2026-12-24 10:40 UTC — assistive access

- Added spoken scene instructions for pointer, zoom, water, ride, drift, and camera-reset controls.
- Added a forced-colors stylesheet so the page controls keep system contrast and visible focus treatment.
- The scheduled cloud pass produced a local accessibility commit but lacked GitHub write authentication. These changes are now applied and pushed from this workstation.
- Reviewed a Chromium forced-high-contrast render; the title, delivery card, and all controls remain legible.

## 2026-12-24 10:44 UTC — wind follows pace

- Connected the postcard's wind note to the ride-speed control so the delivery log responds to the rider's pace.

## 2026-12-24 10:46 UTC — shortcut focus

- Scoped global keyboard shortcuts away from focused buttons and links so native control activation does not trigger a second scene action.

## 2026-12-24 10:49 UTC — mood announcement

- Updated the tide control's accessible name with the active light mood after each change.

## 2026-12-24 10:52 UTC — ripple visibility

- Increased the water ripple's line weight and expansion so a tap reads clearly at smaller viewport sizes.
- Adjusted the ring again after the interaction screenshot showed its line was still too faint.
- Added a screen-space echo over the accepted water click so the ripple remains readable above the moving surface.
- Enlarged the echo's first frame so it reads clearly before the expansion animation begins.

## 2026-12-24 10:58 UTC — live motion preference

- Applied operating-system reduced-motion changes immediately while the page remains open, pausing the ride when reduced motion is enabled.

## 2026-12-24 11:02 UTC — portal motion

- Added a slow parallax sway to the route arch so the landmark moves subtly with the harbor atmosphere.

## 2026-12-24 11:03 UTC — reduced-motion consistency

- Stopped auto camera drift as well as pedaling when a live system change enables reduced motion.

## 2026-12-24 11:04 UTC — camera reset access

- Added a visible camera-reset control for touch screens and made both the button and 0 shortcut stop camera drift before restoring the authored view.

## 2026-12-24 11:09 UTC — reset interaction review

- Rechecked the 390px and 320px layouts; the reset control fits the mobile masthead as an icon while retaining its accessible name.
- Verified in Chromium that Reset View changes drift from enabled to disabled and reports `BACK TO THE POSTCARD`.
- Refreshed `preview.png` so the repository preview shows the reset control and current scene instructions.

## 2026-12-24 11:13 UTC — short-screen masthead spacing

- A 320×568 viewport exposed a collision between the compact wordmark and the field-note kicker.
- Reduced the narrow masthead height and moved the story block down slightly; rechecked at 320×568 and 320×640.

## 2026-12-24 11:18 UTC — keyboard camera navigation

- Added arrow-key orbit and Page Up/Page Down zoom when the scene canvas has keyboard focus, and documented the controls for screen readers and local users.
- Verified the arrow and zoom keys are consumed by the scene; manual navigation stops camera drift.

## 2026-12-24 11:20 UTC — short mobile header clearance

- Reviewing 480×568 revealed the full mobile masthead still collided with the story kicker.
- Added a short-mobile layout rule and checked 320×568, 390×640, and 480×568; the brand row now clears the field note at all three widths.

## 2026-12-24 11:20 UTC — mood and control discoverability

- Checked the Blue Hour palette in Chromium; the title and delivery card stay legible.
- Added an on-page keyboard hint and reviewed its fit at 761px and 1440px widths.

## 2026-12-24 11:22 UTC — exact narrow breakpoint

- Matched the Three.js narrow-camera threshold to the CSS `max-width: 360px` rule, including the exact 360px boundary.
- Rechecked the 360×640 viewport after aligning both breakpoints.

## 2026-12-24 11:24 UTC — module connection warm-up

- Added a preconnect for jsDelivr, which serves the Three.js module and OrbitControls, to begin the connection before the scene module request.

## 2026-12-24 11:26 UTC — mood and reduced-motion review

- Reviewed the Rose Dusk screenshot and confirmed the mood control announces its updated accessible label.
- Emulated reduced motion in Chromium and confirmed the ride and drift start paused with the `STILL POST` readout.

## 2026-12-24 11:28 UTC — background render suspension

- Stop scheduling WebGL frames while the tab is hidden and resume from a fresh clock delta when it becomes visible again.
- Simulated the visibility transition in Chromium; frame requests stopped while hidden and resumed after returning.

## 2026-12-24 11:30 UTC — tablet navigation spacing

- Tightened the masthead and control labels for the 761px–1024px range so the complete navigation stays on one line.
- Reviewed 761×900 and 900×720 screenshots after the adjustment.

## 2026-12-24 11:31 UTC — keyboard shortcut semantics

- Added the camera orbit and zoom shortcuts to the focused scene canvas's `aria-keyshortcuts` metadata.

## 2026-12-24 11:32 UTC — mood documentation accuracy

- Aligned the README mood names with the three palettes presented by the tide control.

## 2026-12-24 11:33 UTC — camera control wording

- Clarified that any manual camera control stops the slow drift, including zoom keys as well as drag and orbit.

## 2026-12-24 11:38 UTC — interaction continuity review

- Rechecked camera drift across a simulated hide/resume cycle; its state persists until a manual orbit key turns it off.
- Confirmed the ride state remains intact and the keyboard camera control still responds after resuming.

## 2026-12-24 11:40 UTC — mobile touch targets

- Enlarged the mobile masthead controls to 36×42px hit areas while keeping the tide label and wordmark inside the 390px layout.
- Reviewed the adjusted header at 390×844 and 320×568.

## 2026-12-24 11:42 UTC — speed slider touch height

- Expanded the mobile range input's touch area to 38px without changing its thin visual track.
- Checked the bottom controls and delivery card at 320×568 and 390×844; they remain clear of each other.

## 2026-12-24 11:43 UTC — keyboard focus path

- Verified Tab focuses the scene canvas with a visible focus ring, then advances to the brand link.
- Confirmed arrow keys are handled only while the canvas is focused, so normal links keep their keyboard behavior.

## 2026-12-24 11:45 UTC — device safe areas

- Made the masthead, controls, and delivery card respect iOS and other display safe-area insets while preserving the authored spacing elsewhere.
- Rechecked the standard 320×568 and 390×844 layouts after the CSS change.
- Emulated 48px top, 20px right, and 34px bottom safe insets in Chromium; the corresponding controls resolve to those offsets.

## 2026-12-24 11:51 UTC — short landscape composition

- A 700×360 viewport wrapped the title to three lines and clipped the ride button.
- Added a compact short-landscape layout that preserves the main title, ride button, postcard, and lower controls.
- Rechecked the layout at 700×360 and 640×360.
- Combined the 700×360 layout with 24px top, 44px side, and 20px bottom safe insets; the header, card, and controls respect those offsets.

## 2026-12-24 11:52 UTC — landscape story accessibility

- Kept the short-landscape story copy available to screen readers while clipping it out of the compact visual layout.
- Rechecked the 700×360 render after changing the copy's presentation.

## 2026-12-24 11:55 UTC — combined interaction smoke review

- Cycled all three moods, changed speed, toggled drift, orbited by keyboard, paused the ride, reset the view, and resized through 320×568, 700×360, and 1440×900.
- Confirmed the canvas and interface stayed live with no page errors through the sequence.

## 2026-12-24 11:57 UTC — landscape safe-area clearance

- Raised the short-landscape story beneath the full mobile masthead hit area when a top safe inset is present.
- Simulated a 700×360 device with a 24px top inset; the story starts 8px below the 42px masthead hit area.

## 2026-12-24 11:59 UTC — short-mobile breakpoint continuity

- Expanded the compact landscape treatment through 500px height and capped the short-mobile headline to preserve its two-line composition.
- Reviewed 700×421, 700×500, and 480×651 after smoothing the height transition.

## 2026-12-24 12:00 UTC — narrow water interaction

- Simulated a tap in the open water at 320×568 and confirmed both the `THE SEA ANSWERED` response and screen-space ripple appear.

## 2026-12-24 12:02 UTC — live motion preference change

- Emulated switching to and from reduced motion while the page was open; ride and drift pause immediately, the pace label follows the preference, and returning to full motion does not auto-start the ride.

## 2026-12-24 12:04 UTC — WebGL fallback controls

- Hid nonfunctional scene controls and removed the unavailable canvas from keyboard navigation when WebGL initialization fails.
- Reviewed both the WebGL-disabled fallback and a normal 390×844 scene render after the change.

## 2026-12-24 12:06 UTC — module network fallback

- Routed failed Three.js module loads through the same noninteractive fallback while keeping the network message distinct from the WebGL message.
- Verified normal rendering, blocked-CDN rendering, and WebGL-disabled rendering in Chromium.

## 2026-12-24 12:10 UTC — short widescreen composition

- At 844×390, moved the story and reduced bottom controls into a compact layout to separate the ride button from the speed slider.
- Reviewed 844×390 with 44px side safe areas and 1024×500 after the change.

## 2026-12-24 12:12 UTC — landscape tablet slider target

- Increased the short-landscape tablet slider hit height to 32px while keeping its one-pixel track.
- Rechecked the 844×390 composition after the touch-area change.

## 2026-12-24 12:14 UTC — browser chrome mood sync

- Synced the browser theme color with Honey Hour, Rose Dusk, and Blue Hour when cycling the scene palette.
- Confirmed the three visible mood labels and corresponding theme colors update in order.

## 2026-12-24 12:15 UTC — compact portrait review

- Reviewed the 320×480 portrait layout; story copy, ride action, postcard, and lower speed control remain within the viewport.

## 2026-12-24 12:16 UTC — mobile hit-area measurements

- Measured each 320px masthead control at 36×42px and the ride-speed slider at 38px tall in Chromium.

## 2026-12-24 12:17 UTC — repository landing page

- Added a root README with the project preview, quick local run command, and a link to the detailed folder guide.

## 2026-12-24 12:19 UTC — accessibility tree review

- Inspected Chromium's accessibility tree: the scene is exposed as a named Canvas with its interaction instructions, and the buttons, slider, and delivery progress expose their labels.

## 2026-12-24 12:21 UTC — narrow interaction regression pass

- Re-ran mood cycling, browser theme color, speed changes, keyboard orbit, drift stop, ride pause, camera reset, and a 320×568 water tap after the latest layout and fallback changes.
- Confirmed the expected final control states and no page errors.

## 2026-12-24 15:06 UTC — extended project checkpoint

- Extended the required completion checkpoint to 2026-12-26 16:00 UTC and rescheduled the ongoing and final review tasks.

## 2026-12-24 15:34 UTC — interactive courier letter

- Added a native letter dialog reachable from the postmark button and the flying envelope's expanded 3D hit target.
- Verified keyboard focus enters and returns from the dialog, the letter fits at 320×480, and water taps still produce ripples instead of opening the letter.

## 2026-12-24 15:41 UTC — guided ripple and letter contrast

- Added the R shortcut for a lower-left open-water target; verified a visible ripple at 320×568, 390×844, 700×360, and 1440×900.
- Checked the letter dialog in forced-colors mode; text, border, close control, and backdrop remain high contrast.

## 2026-12-24 15:44 UTC — courier letter hit target

- Expanded the flying envelope's invisible 3D hit target and made its cursor indicate when the letter is clickable.
- Confirmed the pointer opens the letter, the postmark button restores focus on close, and the visible water surface continues to produce its own ripple.

## 2026-12-24 15:47 UTC — refreshed project preview

- Captured the current 1440×900 scene with the letter control and updated shortcut guidance visible.
- Reviewed the preview image for composition, legibility, and overlap before publishing it with the project.

## 2026-12-24 15:57 UTC — compact letter and keyboard metadata

- Tightened letter spacing for short landscape screens; confirmed the full dialog fits at 700×360 with no page overflow.
- Declared the canvas's T, R, 0, and Space shortcuts alongside orbit and zoom keys, then exercised each action in Chromium.
- Rechecked live reduced-motion changes: the ride pauses, the pace label updates, and normal motion restores the selected pace without restarting the ride.

## 2026-12-24 16:01 UTC — fallback and export review

- Blocked the Three.js CDN to confirm the connection message, unavailable-scene focus cleanup, and successful recovery after restoring the module.
- Confirmed Save View downloads a 1440×900 PNG at a 1440×900 viewport.
- Inspected Chromium's accessibility tree for named controls and states, delivery progress, the ride-speed slider, and the named letter dialog.

## 2026-12-24 16:04 UTC — instanced wheel spokes

- Replaced 36 independently drawn wheel-spoke meshes with two `InstancedMesh` batches sharing one spoke geometry.
- Compared the 1440×900 rendering and reviewed the complete scene at 320×480; both retain the wheel detail and render without page overflow.

## 2026-12-24 16:06 UTC — visible Space shortcut

- Added the Space-to-pause shortcut to the desktop's on-screen look hint and strengthened its text contrast over the sea.
- Reviewed the four-line hint at 1440×900; it remains centered and the page stays within the viewport.

## 2026-12-24 16:14 UTC — ride-linked delivery progress

- Made the envelope and delivery percentage advance with accumulated riding pace, so pause and zero speed hold the current position.
- Chromium confirmed the percentage stayed fixed while paused and at zero speed, then advanced from 35% to 40% after riding resumed at full speed.

## 2026-12-24 16:15 UTC — current scene preview

- Captured the active ride at 1440×900 with the current on-screen keyboard hint, flying letter, and delivery progress visible.
- Checked the preview composition and confirmed the page remains within the viewport before replacing the repository image.

## 2026-12-24 16:19 UTC — instanced boardwalk

- Batched 36 moving planks into four material-preserving `InstancedMesh` groups and their nine brass nails into one additional batch.
- Reviewed the boardwalk at 1440×900 and 320×480; the planks, nail details, shadows, and responsive framing remain visible without page overflow.

## 2026-12-24 16:20 UTC — font source notices

- Added the three remotely loaded Google Fonts families to the third-party notices with their upstream SIL Open Font License 1.1 files and copyright lines.
- Clarified that the font files are fetched at runtime and are not bundled in the repository.

## 2026-12-24 16:21 UTC — post-optimization interaction pass

- Rechecked all three tide palettes and matching browser theme colors after the geometry batching changes.
- Confirmed the R ripple still reaches open water and the courier letter still opens and closes with focus returning to the canvas.

## 2026-12-24 16:24 UTC — modal keyboard isolation

- Suspended scene-level shortcuts while the native letter dialog is open, preventing R and Space from operating on the background scene.
- Confirmed R and Space are inert inside the dialog, Escape still closes it, and both shortcuts resume when the canvas is focused.

## 2026-12-24 16:26 UTC — 3D tap targets after batching

- Confirmed a tap on the flying envelope still opens the letter after wheel and boardwalk instancing.
- Confirmed an open-water tap at 1440×900 still creates its ripple and acknowledgement.

## 2026-12-24 16:28 UTC — remote font fallback

- Blocked both Google Fonts origins at 320×480; the system-font fallback kept the scene available and the page within the viewport.
- Restored the font requests and confirmed the scene remained available without introducing layout overflow.

## 2026-12-24 16:33 UTC — scene craft overview

- Added a concise scene-craft section to the project README describing the procedural shader, dynamic water, lighting palettes, landmarks, drivetrain, and instanced geometry.
- Checked that the feature summary matches the current implementation and avoids repeating the preview or control guidance.

## 2026-12-24 16:37 UTC — very short letter layouts

- Tightened the letter's short-height spacing and removed blank paragraph gaps only in low-height viewports.
- Verified the complete dialog fits at 320×360, 360×400, 480×320, 568×320, 700×360, 320×480, and 390×844; reviewed the tightest layout screenshot for legibility.

## 2026-12-24 16:39 UTC — short-screen forced colors

- Rechecked the 320×360 letter in forced-colors mode; black text, white paper, button outline, and the complete page remain visible without overflow.

## 2026-12-24 16:43 UTC — compact font fallback

- Rechecked the 320×360 letter while both Google Fonts origins were blocked; the system-font fallback still fits and the page stays within the viewport.
- Restored the font requests and confirmed the short dialog still fits with the project typefaces.

## 2026-12-24 16:47 UTC — short portrait story clearance

- Reduced the hero title width on 320×360-class screens and hid the secondary kicker label there so the delivery card cannot cover the headline.
- Reviewed the page screenshot and checked the italic title and ride control both clear the card while the document stays at 320×360.

## 2026-12-24 16:48 UTC — short-title font fallback

- Compared the 320×360 title with Google Fonts blocked and restored; both font stacks keep the full headline clear of the delivery card with no page overflow.

## 2026-12-24 16:49 UTC — accessibility handoff

- Documented the canvas keyboard model, live reduced-motion response, hidden-tab suspension, native letter dialog, forced-colors support, and WebGL/CDN fallback in the project README.
- Checked the handoff text against the implemented controls and current browser reviews.

## 2026-12-24 16:51 UTC — final export regression

- Rechecked Save View after the geometry batching and responsive layout updates; Chromium exported a 1440×900 PNG from the 1440×900 scene without fallback or canvas errors.

## 2026-12-24 16:53 UTC — ride button semantics

- Removed the pressed state from the ride control because its accessible action name changes between Pause and Start.
- Confirmed the two action names in Chromium's accessibility tree and verified Space activates the ride from both the focused canvas and focused native button.

## 2026-12-24 16:55 UTC — live motion preference after button update

- Rechecked reduced-motion transitions: the ride pauses and reads STILL POST; restoring normal motion restores the pace label without restarting the ride.
- Confirmed Space resumes the ride and updates the changing action label after the preference returns to normal.

## 2026-12-24 16:56 UTC — small-screen scene export

- Confirmed Save View exports a 320×360 PNG at a 320×360 short-portrait viewport, with the page and canvas both within the same bounds.

## 2026-12-24 16:59 UTC — dynamic speed slider name

- Removed the slider's static `aria-label` so its associated visible label carries the current pace in the accessible name.
- Chromium's accessibility tree now reports RIDE PACE LEISURELY initially and RIDE PACE SNAIL MAIL when speed is set to zero.

## 2026-12-24 17:00 UTC — Three.js module preload

- Preloaded the pinned Three.js core and OrbitControls addon from the exact URLs already used by the import map.
- Chromium loaded the scene successfully and showed one resource request for each module, without duplicate transfers.

## 2026-12-24 17:03 UTC — compact touch target sizing

- Measured the 320×360 postmark, dialog close button, ride control, and speed slider at 37×37px, 36×36px, 163×44px, and 141×38px respectively.

## 2026-12-24 17:05 UTC — markup reference review

- Scanned the HTML for duplicate IDs and unresolved label, ARIA, controls, and fragment references; all 22 IDs are unique and all local references resolve.

## 2026-12-24 17:07 UTC — module preload failure recovery

- Blocked jsDelivr after adding module preloads; the connection message still appeared, the canvas left the tab order, and scene tools were hidden.
- Restored the CDN and confirmed the 1440×900 scene loaded again.

## 2026-12-24 17:09 UTC — responsive regression matrix

- Rechecked page bounds, title/card clearance, and dialog fit at 320×360, 320×480, 360×400, 390×844, 700×360, 1024×500, and 1440×900.
- All seven Chromium viewports remained within their viewport, and the complete letter fit in each.

## 2026-12-24 17:10 UTC — unavailable WebGL fallback

- Disabled WebGL and confirmed the specific fallback notice, removal of the canvas from keyboard focus, and hiding of scene controls.
- Reviewed the fallback screenshot; the remaining postcard content stays readable with no dead controls.

## 2026-12-24 17:12 UTC — orbit and zoom stress pass

- Dragged the camera into a steep side angle and zoomed after the InstancedMesh changes.
- Confirmed the full boardwalk, brass details, wheel spokes, and pelican remain rendered with no page overflow.

## 2026-12-24 17:16 UTC — keyboard drift stop

- Retested with the local preview server online: T turns camera drift on, and a canvas-focused Arrow Left stops it and updates the drift button's pressed state.

## 2026-12-24 17:26 UTC — cold-profile module startup

- Moved the import map before both module preloads so bare `three` imports resolve on a first visit as well as a cached visit.
- Launched a fresh Chromium profile and confirmed the pinned Three.js modules loaded, the scene became available, and the canvas resized from its default dimensions.

## 2026-12-24 17:29 UTC — live delivery waypoints

- Replaced the postcard's generic route caption with five named legs tied to the flying envelope's progress, and included the current leg in the accessible progress text.
- Watched the courier advance from Outer Harbor through Open Water to Cloud Bank; at 320×360 the card stayed readable and the document remained within the viewport.
- Refreshed the 1440×900 preview with the live waypoint card and the Leisurely ride setting.

## 2026-12-24 17:34 UTC — polite waypoint announcement

- Made the current route leg an atomic polite live update and only replace its text when the courier reaches a different leg.
- Confirmed the 20% transition to Open Water updates the route name and accessible progress value at 320×360 without document overflow.
- Confirmed Chromium's accessibility tree exposes the waypoint text under a polite, atomic live region.

## 2026-12-24 17:39 UTC — paused drivetrain buffers

- Guarded the boardwalk instance updates, wheel rotations, and pedal limb transforms behind positive travel so paused or zero-speed scenes do not upload unchanged drivetrain matrices.
- Rechecked both pause and active ride at Snail Mail speed on a 320×360 viewport; delivery stayed at 19% and the canvas stayed within its viewport.
- Confirmed the positive-travel path still advances from 19% to 20% at full speed and switches the route to Open Water.

## 2026-12-24 17:45 UTC — moving route beacon

- Brightened and enlarged the next marker on the 13-beacon sky route as the courier advances, tying the map's light trail to the delivery progress.
- Reviewed the active marker and matching route label at 1440×900 and 320×360; both layouts stayed inside their viewports.
- Refreshed the desktop preview to show the next beacon in its active state.

## 2026-12-24 17:47 UTC — markup and preload audit

- Rechecked all 23 HTML IDs and their local label and ARIA references; there are no duplicates or unresolved targets.
- Confirmed both module preload URLs still match the import map after the cold-start ordering fix.

## 2026-12-24 17:51 UTC — compact control regression

- Forced the longest waypoint label at 320×360; “Lighthouse reach” wraps inside the card without document overflow.
- Rechecked pause, zero-speed delivery, Rose Dusk theme color, and Save View at 320×360; the progress stayed at 19%, the pace label read Snail Mail, and Save View produced the named PNG data URL.

## 2026-12-24 17:52 UTC — reduced-motion beacon pulse

- Added a restrained pulse to the highlighted next waypoint; its amplitude follows the scene's existing reduced-motion factor.
- Reloaded and reviewed the active beacon at 1440×900; the route and scene remained available within the viewport.

## 2026-12-24 17:55 UTC — reduced-motion transition after load

- Emulated reduced motion after the scene loaded; the ride stayed paused and both pace labels changed to Still Post.
- Restored normal motion and confirmed the selected Leisurely pace returned without restarting the ride at 320×360.

## 2026-12-24 17:59 UTC — complete waypoint run

- Ran the courier at full speed through all five live legs on 320×360: Outer Harbor (19%), Open Water (20%), Cloud Bank (40%), Lighthouse Reach (60%), and Home Stretch (80%).
- Confirmed each route name matched its accessible progress phrase, the scene remained available, and the document stayed within 320×360 throughout.

## 2026-12-24 18:01 UTC — traced delivery route

- Added a bright route segment that grows behind the letter from the harbor to its current position, while the next beacon continues to pulse ahead.
- Reviewed the letter and route trace together at 1440×900 and 320×360; the scene remained available and both documents stayed within their viewports.
- Confirmed a live 19%→20% transition advances the route trace with the courier and switches the spoken progress to Open Water.
- Refreshed the desktop preview to show the growing delivery trail.

## 2026-12-24 18:05 UTC — route trace orbit pass

- Dragged to a steep view and zoomed after adding the progress trace; the letter, trail, and delivery card remained rendered.
- Confirmed the canvas and document stayed at 1440×900 with no fallback or page overflow.

## 2026-12-24 18:06 UTC — Blue Hour explored view

- Switched to Blue Hour after a steep orbit and zoom; the tide label and matching browser theme color updated while the route card remained readable.
- Confirmed the scene stayed available at 1440×757 without document overflow.

## 2026-12-24 18:09 UTC — smooth route trace

- Increased the route trace to 160 points and now extend its draw range as the courier advances, without replacing the static vertex buffer.
- Instrumented a 320×360 full-speed pass; the trace advanced from vertices 36 to 38 as delivery crossed 20% into Open Water, with no fallback or overflow.

## 2026-12-25 01:10 UTC — reset target relation

- Linked Reset View to the scene canvas with `aria-controls` so its affected view is explicit in the accessibility tree.
- Confirmed Chromium exposes the canvas relationship and that activating Reset View after Drift restores `aria-pressed="false"` with the scene still available.

## 2026-12-25 01:11 UTC — forced-colors waypoint fit

- Reviewed the longest waypoint name in forced-colors mode at 320×360; its text stayed black on white and wrapped within the delivery card.
- Confirmed the scene remained available and the document stayed within the viewport.

## 2026-12-25 01:13 UTC — drift reset stability

- Enabled camera drift, activated Reset View, then compared the authored composition immediately and 1.8 seconds later.
- The drift button returned to `aria-pressed="false"` and the camera framing stayed fixed while ambient scene details continued moving.

## 2026-12-25 01:14 UTC — route loop endpoint

- Adjusted the trace vertex count to include the terminal route point as progress reaches the loop boundary, while clamping it to the 161 available vertices.
- Checked representative counts from the route start through 99.9999%; the line now reaches its final point before progress wraps.

## 2026-12-25 01:16 UTC — short landscape viewport

- Reviewed the postcard and open letter at 360×280; both fit the exact viewport without clipping, and the title, ride control, delivery card, and footer keep their own space.
- Confirmed the scene stayed available with no document overflow.

## 2026-12-25 01:22 UTC — focus-aware camera shortcuts

- Exposed T and 0 on the Drift View and Reset View controls and allow each shortcut when its matching button has focus.
- Verified T does not toggle from the speed slider or Reset View, while T on Drift and 0 on Reset work and keep `aria-pressed` synchronized.
- Confirmed Chromium's accessibility tree exposes the T and 0 shortcuts and the Reset View relation to the canvas.

## 2026-12-25 01:24 UTC — shortcut reference audit

- Rechecked all 23 IDs, the Reset View canvas reference, and the canvas, Drift View, and Reset View shortcut declarations; all targets resolve and no IDs are duplicated.

## 2026-12-25 01:27 UTC — ride keyboard activation

- Exposed Space on the ride button so assistive technology can identify its native activation key.
- Confirmed Space on the focused button toggles Pause to Start, and Chromium exposes the Space shortcut in the accessibility tree.

## 2026-12-25 01:31 UTC — reset after a drag

- Saved the authored camera state before resetting OrbitControls, clearing leftover orbit and pan damping from the previous drag.
- Dragged to a new angle, reset immediately, and compared the composition after 1.8 seconds; the authored framing stayed fixed and drift remained off.

## 2026-12-25 01:33 UTC — drift reset across resize

- Kept Drift View active while resizing from 1440×900 to 500×700; its pressed state stayed synchronized and the document fit both viewports.
- Reset on the resized view, then returned to 1440×900; drift remained off and the scene stayed available.

## 2026-12-25 01:36 UTC — keyboard nudge after drag

- Dragged the camera, immediately applied Arrow Left on the focused canvas, then compared the view with a frame 1.8 seconds later.
- The keyboard nudge held its new angle without residual pointer damping; the scene stayed available at 1440×900.

## 2026-12-25 01:51 UTC — loading recovery and increased contrast

- Added a canvas busy state that ends after the first rendered frame, plus reversible scene availability so recovered contexts restore the canvas description, keyboard focus, and scene controls.
- Simulated a blocked Three.js CDN request in Chromium; the fallback hid scene controls, removed the canvas from the tab order, and hid its instructions from assistive technology. Reloaded with the CDN restored and confirmed the canvas returned to its normal accessible state.
- Used `WEBGL_lose_context` to force context loss and restoration; confirmed the reconnecting fallback, recovered canvas state, and polite “harbor is back” toast.
- Increased contrast around the delivery card, its postmark, progress track, slider readout, and small scene controls. At 320×360, every masthead tool remained inside the viewport, the page measured exactly 320×360, and the card text stayed light on its dark surface.

## 2026-12-25 01:57 UTC — keyboard light cycling

- Added M as a shortcut for the three light palettes and exposed it on the scene canvas and Change Tide button.
- Updated the keyboard instructions and README, then checked in Chromium that M cycles from the focused canvas or tide button and does nothing while the speed slider is focused.

## 2026-12-25 02:04 UTC — Moonpost lighting

- Added a fourth, cool Moonpost palette with a blue-violet sky, warm horizon, matching browser theme color, night-adapted scene copy, and a crescent icon on the light control.
- Cycled through the new mood in Chromium and confirmed its active label and theme color. Reviewed the rendered scene at desktop size; its cream title and copy remain readable against the dusk sky.
- Checked increased contrast and forced colors in Moonpost. Controls keep dark text on their light surfaces, the delivery card uses a solid backdrop and stronger border, and forced colors returns title, controls, and card to system text and canvas colors.
- Confirmed the page stays within the 320×360 mobile viewport with the new mood active.

## 2026-12-25 02:09 UTC — Moonpost preview

- Captured a clean 1440×900 Moonpost frame without keyboard focus or toast overlays and added it to the README beside the Honey Hour preview.
- Reviewed the saved screenshot and confirmed it shows the new crescent control, cool sky, warm boardwalk, courier, and live delivery card.

## 2026-12-25 02:11 UTC — mood-named scene exports

- Changed Save View downloads to include the active light palette in the PNG filename, so saved scenes can be kept together without ambiguous duplicate names.
- Checked the generated names in Chromium for Honey Hour and Moonpost: `the-long-way-home-honey-hour.png` and `the-long-way-home-moonpost.png`.

## 2026-12-25 03:56 UTC — full-screen harbor view

- Added F on the focused scene canvas to enter or leave full-screen view, with a polite state toast and Escape support.
- Verified F enters the scene shell, F exits it, Escape exits it, and F on the speed slider leaves full screen off.

## 2026-12-25 04:00 UTC — touch full-screen control

- Added a visible Full Screen toggle to the scene tools and synchronized its accessible pressed state and changing action name with the browser full-screen state.
- At 320×360, the five header controls remained 36×42px with a small gap after the wordmark and no page overflow. A touch-style click entered full screen, and Escape restored the button to its off state.
- Confirmed the five-control header also fits at 1024×768 and 1440×900.

## 2026-12-25 04:04 UTC — easier pace control

- Expanded the desktop ride-speed slider hit area to 32px and its visible thumb to 16px, keeping negative margins so the slim control row does not grow.
- Preserved 38px mobile targets and the compact 1024×500 layout with explicit responsive margins.
- Measured slider targets at 32px on 1440×900 and 1024×500, and 38px on 320×360 and 700×360. All pages stayed within their viewport; reviewed the larger thumb in the desktop render.

## 2026-12-25 04:06 UTC — full-screen toggle semantics

- Kept the Full Screen control's accessible name stable and used `aria-pressed` for its actual state, while the visible label still changes between entering and exiting.
- Chromium's accessibility tree reports “Full-screen scene view” with pressed=false/true/false across Space activation and Escape exit.

## 2026-12-25 04:08 UTC — goal checklist refresh

- Updated the persisted goal checklist to capture the four light moods, full-screen viewing, mood-named exports, mobile controls, contrast modes, and renderer recovery now present in the project.
- Kept the required 2026-12-26 16:00 UTC checkpoint and the rule to make useful changes rather than wait.

## 2026-12-25 04:09 UTC — current interface previews

- Refreshed Honey Hour and Moonpost at the same 1440×900 viewport so both README previews show the current Full Screen control and enlarged pace slider.
- Reviewed both PNGs without focus or toast overlays; each has the postcard scene and its live delivery card at the route start.

## 2026-12-25 04:25 UTC — separate Moonpost crescent

- Replaced the Moonpost sun disk with a procedural 3D crescent and kept the normal sun, glow, and ring together in a separate visual group for the other moods.
- Reduced the Moonpost sky corona to zero and separated mood-transition timing from the capped scene-motion step. Under software-rendered low frame rates, the night palette settled within 1.6 seconds instead of retaining a second, offset glow.
- Captured and reviewed a clean 1440×900 Moonpost frame with the crescent, Full Screen control, enlarged slider, and live route card; updated the README preview and goal checklist.

## 2026-12-25 04:28 UTC — Moonpost context restoration

- Forced WebGL context loss and restoration while Moonpost was active. The fallback hid the unavailable scene, and restoration returned its canvas description, tab focus, and controls.
- Captured the restored frame and confirmed the shader and separate crescent geometry rendered together after recovery.

## 2026-12-25 04:30 UTC — Moonpost PNG export

- Exported the active Moonpost scene through Save View after the crescent and sky-shader changes.
- Verified the real download name `the-long-way-home-moonpost.png`, 1440×900 PNG dimensions, and the crescent in the exported frame.

## 2026-12-25 05:15 UTC — repository landing gallery

- Added the Moonpost preview to the repository-root README so both the warm opening scene and the crescent night route are visible from the GitHub landing page.
- Confirmed the two README image paths resolve to the checked 1440×900 PNGs.
