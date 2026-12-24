# Santa Claw

## Publishing

Automatically publish completed updates to GitHub Pages unless the user asks to keep a change local. No separate approval is needed.

1. Run `npm test` and `npm run build`. Resolve any failures before publishing.
2. Commit the changes for the task and push to `origin/main` to trigger the Publish Santa Claw workflow.
3. Check the workflow for that commit and verify that [the live game](https://reynish.github.io/santa-claw/) serves the new build before reporting it live.
