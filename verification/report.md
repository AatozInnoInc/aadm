# Seed corpus verification report

Corpus: seed-v2

- Outcome match rate: 58 of 98
- Guess check: 3 of 16
- Clusters: 33, covering 62 divergences

## Match rate by checkpoint

| Checkpoint | Matched |
|---|---|
| C2 | 52 of 70 |
| C4 | 6 of 28 |

## Clusters, largest first

| Fingerprint | Count | Sample |
|---|---|---|
| `C4\|expected=text-primary\|actual=ambiguous` | 6 | shadcn-light:--card-foreground |
| `C2\|expected=none\|actual=text-inverse` | 4 | material-light:--md-sys-color-primary-container |
| `C4\|expected=bg-elevated\|actual=ambiguous` | 4 | primer-light:--bgColor-muted |
| `C4\|expected=bg-sunken\|actual=ambiguous` | 4 | primer-light:--bgColor-inset |
| `C2\|expected=border-default\|actual=bg-sunken` | 2 | shadcn-light:--input |
| `C2\|expected=border-subtle\|actual=border-default` | 2 | material-light:--md-sys-color-outline-variant |
| `C2\|expected=none\|actual=bg-elevated` | 2 | shadcn-light:--secondary |
| `C2\|expected=none\|actual=error` | 2 | material-light:--md-sys-color-on-error |
| `C2\|expected=none\|actual=text-accent` | 2 | shadcn-light:--accent-foreground |
| `C2\|expected=text-primary\|actual=bg-base` | 2 | material-light:--md-sys-color-on-background |
| `C2\|expected=text-secondary\|actual=bg-elevated` | 2 | material-light:--md-sys-color-on-surface-variant |
| `C3-guesses\|expected=bg-elevated\|guesses=bg-base+text-inverse+text-primary` | 2 | primer-light:--bgColor-muted |
| `C3-guesses\|expected=bg-sunken\|guesses=bg-base+text-inverse+text-primary` | 2 | primer-light:--bgColor-inset |
| `C4\|expected=accent-primary\|actual=ambiguous` | 2 | shadcn-light:--primary |
| `C4\|expected=bg-base\|actual=ambiguous` | 2 | material-light:--md-sys-color-surface |
| `C4\|expected=bg-overlay\|actual=ambiguous` | 2 | material-light:--md-sys-color-surface-container-high |
| `C4\|expected=text-inverse\|actual=ambiguous` | 2 | primer-light:--fgColor-onEmphasis |
| `C6-unreadable\|expected=text-primary\|actual=bg-base` | 2 | material-light:--md-sys-color-on-background |
| `C6-unreadable\|expected=text-secondary\|actual=bg-elevated` | 2 | material-light:--md-sys-color-on-surface-variant |
| `C3-guesses\|expected=bg-base\|guesses=accent-primary+text-accent` | 1 | material-light:--md-sys-color-surface |
| `C3-guesses\|expected=bg-base\|guesses=border-default+border-subtle` | 1 | material-dark:--md-sys-color-surface |
| `C3-guesses\|expected=bg-elevated\|guesses=border-default+border-subtle` | 1 | material-dark:--md-sys-color-surface-container |
| `C3-guesses\|expected=bg-elevated\|guesses=border-default+text-secondary` | 1 | primer-dark:--bgColor-muted |
| `C3-guesses\|expected=bg-overlay\|guesses=bg-base+text-inverse+text-primary` | 1 | material-light:--md-sys-color-surface-container-high |
| `C3-guesses\|expected=bg-overlay\|guesses=border-default+border-subtle` | 1 | material-dark:--md-sys-color-surface-container-high |
| `C3-guesses\|expected=bg-sunken\|guesses=accent-primary+text-accent` | 1 | primer-dark:--bgColor-inset |
| `C3-guesses\|expected=bg-sunken\|guesses=border-default+border-subtle` | 1 | material-dark:--md-sys-color-surface-container-highest |
| `C3-guesses\|expected=text-primary\|guesses=border-default+border-subtle` | 1 | material-light:--md-sys-color-on-surface |
| `C6-contrast\|fg=border-default\|bg=bg-base\|target=3` | 1 | builtin/synthwave:border-default/bg-base |
| `C6-contrast\|fg=border-default\|bg=bg-elevated\|target=3` | 1 | builtin/synthwave:border-default/bg-elevated |
| `C6-contrast\|fg=error\|bg=bg-base\|target=4.5` | 1 | builtin/synthwave:error/bg-base |
| `C6-contrast\|fg=text-inverse\|bg=accent-primary\|target=4.5` | 1 | builtin/synthwave:text-inverse/accent-primary |
| `C6-contrast\|fg=text-secondary\|bg=bg-elevated\|target=4.5` | 1 | builtin/synthwave:text-secondary/bg-elevated |
