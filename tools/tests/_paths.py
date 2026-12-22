"""Shared paths: this folder, the repo root, and where screenshots and reports go (GW_OUT, default <temp>/griffinwood-tests)."""
import os, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
OUT = os.environ.get('GW_OUT') or os.path.join(tempfile.gettempdir(), 'griffinwood-tests')
os.makedirs(OUT, exist_ok=True)
