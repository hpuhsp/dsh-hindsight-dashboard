# Notice

`dsh-hindsight-dashboard` is an independent implementation.

Design review referenced the MIT-licensed plugin
<https://github.com/Apauto-to-all/dsh-hindsight-control-plane> (`0.1.1`) and
the official Hindsight packages. No source code was copied from that plugin;
the third-party implementation differs in UI placement, dependency handling,
process ownership, and HTTP surface. If future changes do copy code, add the
copyright and MIT license text of the source here.

The plugin depends on and launches the official
`@vectorize-io/hindsight-control-plane` package (ISC license), which is not
vendored into this repository.
