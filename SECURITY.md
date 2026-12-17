# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue or pull request for a suspected vulnerability.

Include the affected package and version, what an attacker can do, and the smallest steps or code that reproduce it. You will get an acknowledgement, and we will keep you informed until a fix is released and, if you wish, credit you in the advisory.

## Supported versions

WeiUI is pre-1.0. Only the latest published release of each package receives security fixes; fixes ship as a new patch or minor release, and older 0.x releases are not patched.

| Version                  | Supported |
| ------------------------ | --------- |
| Latest published release | Yes       |
| Older releases           | No        |

## Scope

In scope: the published `@weiui/*` packages (tokens, CSS, a11y, core, React, Vue, Svelte, Elements, icons, CLI, MCP server) and their build and release workflows. Out of scope: vulnerabilities in third-party dependencies that do not affect WeiUI's use of them (report those upstream), and the documentation site's demo content.
