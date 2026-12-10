# v3 implementation notes

- Two initial browser checks timed out waiting for the scan request. Server logs showed that SQLite rejected the unqualified `root` column in the tag list query. The fix qualifies it as `videos.root`.
- The first manual scan probe used POST and received HTTP 405. The existing scan control and scan API use GET.
- Libraries upgraded from v1 lack historical first-seen data. The first v3 scan assigns a timestamp to previously indexed videos it encounters. Later scans preserve that timestamp.
