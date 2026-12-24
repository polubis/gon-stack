---
ticket: VYB-1360
scope: parka/knowledge
summary: Visitors of a shared link can rate a reel with five reactions
why: Readers of shared materials had no way to tell the author what they think, as 4markdown readers can
date: 2026-12-24
---

- the rated resource is the reel: the button sits in the reel header, where every other control acts on the reel on screen
- the header button has no border, background or shadow, rated or not, like the other header buttons; the picker keeps the round surface on the selected reaction
- no hint under the button, so the header takes no extra room; the idle jump, the burst after sending and the sounds stay
- one rating per reel and account, per browser for anonymous readers; it can be changed, like the remix of the reference
  - signing in takes over the anonymous rating, signing out cannot add a second one
  - clearing browser storage still gives an anonymous reader a new identity, no personal data is collected to stop that
- own table `knowledge_share_ratings`, written only through a security definer function reusing `knowledge_exam_access`
- picker, animations and synth sound ported from 4markdown `resource-judgement`, restyled with app tokens and lucide icons
  - sounds follow the app sound switch; the 1-10 score picker of the reference is not ported
- ratings are stored for the owner to read, but no owner view or counts yet
