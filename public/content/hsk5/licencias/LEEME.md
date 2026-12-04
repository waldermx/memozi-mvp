# Licencias de los datos del paquete HSK5

El código de MemoZi es AGPL-3.0-only (GNU Affero General Public License, solo la versión 3). Los datos tienen licencias propias que se conservan aparte (ADR-0006):

- **CC-CEDICT (instantánea del 27 de noviembre de 2026)**: CC BY-SA 4.0. https://creativecommons.org/licenses/by-sa/4.0/
- **Make Me a Hanzi: trazos y medianas (commit bddc96d)**: Arphic Public License. https://github.com/skishore/makemeahanzi/blob/bddc96d41bef78427ed0e034e9f7e31d71fd1b92/COPYING
- **Make Me a Hanzi: radicales (commit bddc96d)**: LGPL-3.0-or-later. https://www.gnu.org/licenses/lgpl-3.0.html
- **Make Me a Hanzi: texto de licencias (commit bddc96d)**: Ver el texto. https://github.com/skishore/makemeahanzi/blob/bddc96d41bef78427ed0e034e9f7e31d71fd1b92/COPYING
- **complete-hsk-vocabulary: lista de HSK 1 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: lista de HSK 2 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: lista de HSK 3 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: lista de HSK 4 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: lista de HSK 5 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: lista de HSK 6 de 2010 (commit 4ce901f)**: MIT (compilación); significados de CC-CEDICT, CC BY-SA 4.0. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **complete-hsk-vocabulary: texto de la licencia MIT (commit 4ce901f)**: MIT. https://github.com/drkameleon/complete-hsk-vocabulary/blob/4ce901fc7e7b4e6efcc268fe42994c4445584511/LICENSE
- **audio-cmn: grabaciones de 64k/hsk/ (commit f759a0f); content/data/audio-cmn.psv fija el SHA-256 de cada archivo**: CC BY-SA 3.0 Estados Unidos (Yue Tan, colección Shtooka). https://creativecommons.org/licenses/by-sa/3.0/us/

Las definiciones en español son una traducción propia a partir de CC-CEDICT y se publican bajo CC BY-SA 4.0. Las de HSK 2 y 3 son un borrador hecho con asistencia de IA (ADR-0019); las de HSK 4 a 6, un borrador escrito con IA (ADR-0037). Ninguna de las dos tiene todavía revisión humana (ADR-0051).

Las lecciones por tema (reparto y títulos) son propias y se publican bajo CC BY-SA 4.0. Se guiaron por el HSK Standard Course (Jiang Liping, Beijing Language and Culture University Press) y por el mazo de Anki mandarin-hsk-standardcourse-anki de RoelTim, solo como referencia (ADR-0038). Las grabaciones tienen su propia licencia: ver audio-cmn.md (ADR-0036).

En caracteres.json, el significado de cada radical (radicalMeaning) es un borrador propio escrito con IA a partir de CC-CEDICT, bajo CC BY-SA 4.0. El significado de cada carácter (meaning) sigue la misma fuente y licencia. El origen de cada carácter (etymology) es la pista de Make Me a Hanzi (dictionary.txt) traducida al español con IA; como su fuente, se publica bajo LGPL-3.0 o posterior (ver COPYING). Los tres están pendientes de revisión humana (ADR-0039, ADR-0048 y ADR-0051).
