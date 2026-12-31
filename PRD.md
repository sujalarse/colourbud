# Colourbud product requirements
## Purpose
Give parents a moderated place to share children's creative work, recognise effort and discuss activities. Visitors can browse sample illustrations. Parents control submissions and moderators control visibility.

## Page and acceptance criteria
1. Gallery shows clearly labelled examples and category filters. Members also see approved family art. Featured work appears first.
2. Authentication supports parent registration with adult confirmation, sign-in and logout. Child profiles cannot log in.
3. Dashboard shows the signed-in member's submissions and decisions. Authors can delete submissions.
4. Profile supports private nicknames and coarse age bands. Deleting an artist removes their linked work. No location, school or birth date is required.
5. Upload accepts JPEG or PNG with a title, category, description, artist and parental permission. The initial status is pending.
6. Artwork detail displays the work, reversible likes and moderated replies. Each account can like each piece once.
7. Forum groups discussions under Materials, Activities and Advice. Replies require approval. Reports hide approved items until review.
8. Admin is restricted to moderators. Review pending and reported work, reject, approve or feature artwork, review past decisions and suspend or restore parents. Suspension invalidates sessions and hides their submissions from other parents.

## Information flow
The browser loads static assets and requests session state. The Worker validates input, checks the session and queries D1. A parent owns child profiles and submissions. Each artwork belongs to one artist. Replies reference a parent post. Likes and reports link one user to one post. The browser requests images separately and the Worker checks visibility again.

## Measures
Track uploads, approved threads, parents who signed in within 30 days, likes, approved replies, open reports and the percentage of submissions outside pending or held states. These describe recorded activity. A completed review does not establish that a decision was correct.

## Release gates
Test desktop and mobile navigation, category filtering, ownership, rejection, reporting, withdrawal, disabled users and the live URL from a signed-out browser. Check that an anonymous request cannot read a member image. Restrict demonstrations to invented profiles and sample art until privacy and consent processes have been independently reviewed.

## Exclusions
No direct messaging, real-time classes, commerce, competitive rankings, AI judging or native phone application. Following is optional and deferred.
