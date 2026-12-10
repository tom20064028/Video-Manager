# Video Manager v6 implementation notes

- The existing v1 branch is named `main` in this repository. The v6 worktree was created from its tip at `72fb1eb`.
- The first Chromium run submitted a search before the Library navigation finished. The verification script now waits for the destination URL and result count.
- The second Chromium run found that cached video metadata could load before the React handler attached. The player now checks metadata readiness when the video element attaches and also handles the metadata event. The full run passed after that fix.
- A detached launch attempt exited with its shell. The production server was started in a persistent command session and verified on port 3005.
