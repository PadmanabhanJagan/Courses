# Learn Linux

An interactive Linux command-line course: 44 lessons in 9 worlds on a night-time level map, from your first `pwd` to pipes, permissions, processes, shell scripts, services, cron and SSH keys.

- A simulated **Ubuntu 24.04 server** runs in the page. Its Bash-like shell has quotes, variables, globs, pipes, redirection (`>`, `>>`, `2>`, `2>&1`), `&&` / `||` / `;`, command substitution, arithmetic, `if`, `for` and `while`, and runnable scripts with arguments.
- More than 80 commands: files and folders (`ls`, `cd`, `cp`, `mv`, `rm`, `mkdir`, `ln -s`, `find`, `du`, `df`), text tools (`grep`, `sort`, `uniq`, `cut`, `wc`, `tr`, `sed`, `awk`), users and permissions (`id`, `chmod`, `chown`, `sudo`), processes (`ps`, `pgrep`, `kill`), and administration (`apt`, `systemctl`, `journalctl`, `crontab`, `tar`, `ip`, `ping`, `ssh-keygen`).
- Permissions are enforced: you need `sudo` for `/etc/shadow`, the sticky bit protects `/tmp`, and scripts need execute permission.
- The canvas shows the **terminal**, a live **filesystem tree** (new, changed and deleted files are marked; click any file to inspect its permission bits), a **pipeline viewer** with the output of every stage of a `|` chain, and the state of systemd services.
- Exercises are checked by comparing the result (output, files, services, crontab) with the answer, so any correct command works.
- XP, levels, streaks and badges; progress is saved in your browser.

Every lesson links to its sources: the GNU Bash, Coreutils, grep, sed, gawk, tar and Findutils manuals, the Linux man-pages project (man7.org), the Filesystem Hierarchy Standard, systemd's manual pages and the OpenSSH manuals. The server, its files, users and logs are made up. It's a learning tool, not a full Linux system.
