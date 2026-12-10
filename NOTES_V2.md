# Version 2 notes

The browser test initially selected the folder control by its exact label. The browser included the option names in the wrapped label. The next attempt matched both the visible control and a hidden control retained during navigation. The test now targets the visible control and checks the returned cards. See ACCEPTANCE_V2.md for the final result.

An early build exposed an incomplete scanner edit. Restoring the traversal and applying the fingerprint changes inside the scan loop resolved the build error.

Fresh browser contexts exposed a resume race when the video loaded metadata before React hydrated. The player now checks existing metadata and listens for it when needed.
