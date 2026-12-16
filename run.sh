#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [[ $# -gt 1 || (${1-} != "" && ${1-} != "--voice") ]]; then
    printf 'Usage: %s [--voice]\n' "$0" >&2
    exit 2
fi
if [ ! -d .venv ]; then python3 -m venv .venv; fi
source .venv/bin/activate
if [ ! -f .env ]; then cp .env.example .env; fi
if [[ ${1-} == "--voice" ]]; then
    python -m pip install -r requirements-speaker.txt
    python setup_voice.py
else
    python -m pip install -r requirements-local.txt
fi
python app.py
