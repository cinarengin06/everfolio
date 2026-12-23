#!/bin/bash
set -eu
# Ship only the static viewer, never the app or a private credential.
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cp viewer/index.html viewer/viewer.js viewer/privacy.html viewer/terms.html viewer/delete.html viewer/account.js viewer/legal.css "$dir"
node --env-file=.env.local -e '
const url=process.env.EXPO_PUBLIC_SUPABASE_URL.replace(/\/$/,""),key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)||url!=="https://jjtytanuvutnxboeehin.supabase.co")throw Error("Invalid public config");
console.log("const config="+JSON.stringify({url,key})+";")' >"$dir/config.js"
parent=$(git ls-remote origin refs/heads/gh-pages|cut -f1)
if [ -n "$parent" ];then git fetch origin gh-pages; fi
# Keep the shared app website when refreshing the portfolio reader.
music=$(for f in assets/music/*.mp3; do printf '100644 blob %s\t%s\n' "$(git hash-object -w "$f")" "${f##*/}"; done | git mktree)
tree=$({ printf '040000 tree %s\tmusic\n' "$music"; for f in index.html viewer.js config.js privacy.html terms.html delete.html account.js legal.css; do printf '100644 blob %s\t%s\n' "$(git hash-object -w "$dir/$f")" "$f"; done; if [ -n "$parent" ]; then git ls-tree "$parent" -- apps; fi; } | git mktree)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m 'Publish standalone portfolio reader [skip ci]')
git -c core.hooksPath=/dev/null push origin "$commit:refs/heads/gh-pages"
