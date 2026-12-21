# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue or pull request for a suspected vulnerability.

Include the affected package and version, what an attacker can do, and the smallest steps or code that reproduce it. You will get an acknowledgement, and we will keep you informed until a fix is released and, if you wish, credit you in the advisory.

## Supported versions

WeiUI is at 0.x (see [VERSIONING.md](../VERSIONING.md)). Only the latest published release receives security fixes; fixes ship as a new patch or minor release, and older 0.x releases are not patched.

| Version                  | Supported |
| ------------------------ | --------- |
| Latest published release | Yes       |
| Older releases           | No        |

## Scope

In scope: the published packages `@wx-dev/ui` (every runtime, the CSS, the tokens, the core and the icons are subpaths of it), `@wx-dev/ui-cli` and `@wx-dev/ui-mcp`, and their build and release workflows. The AI components render model output, tool results and source URLs: a way to make them run script, load a resource from a page the user did not allow, or follow a link whose protocol is not allowed is a vulnerability in scope. Out of scope: vulnerabilities in third-party dependencies that do not affect WeiUI's use of them (report those upstream), and the documentation site's demo content.
