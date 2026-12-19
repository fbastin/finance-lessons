#!/usr/bin/env sh
# Copies the lessons into a site folder:
#   ./deploy.sh path/to/site/finance [HOME_URL]
# Everything the pages need is copied (index.html, shared/, lib/, lessons/ with their tests,
# which the pages link to); tools/ and the repository files are not. Files of the site folder
# that no longer exist here are removed: give a folder that holds only the lessons.
# With HOME_URL, the list of lessons gets a "← Home" link to that address.
set -e
[ -n "$1" ] && [ -d "$1" ] || { echo "Usage: $0 SITE_FOLDER [HOME_URL]" >&2; exit 1; }
SITE=$(cd "$1" && pwd)
cd "$(dirname "$0")"
rsync -a --delete --exclude '.*' index.html LICENSE shared lib lessons "$SITE/"
if [ -n "$2" ]; then
  sed -i "s|href=\"/\" data-host-home hidden|href=\"$2\" data-host-home|" "$SITE/index.html"
fi
echo "Deployed to $SITE"
