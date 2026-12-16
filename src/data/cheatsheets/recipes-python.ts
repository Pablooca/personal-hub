import source from './recipes-python.md?raw'
import type { CheatSheet } from './types.ts'

export const RECIPES_PYTHON: CheatSheet = {
  id: 'recipes-python',
  pillar: 'recipes',
  name: 'Python',
  title: 'Recetas de Python',
  version: '3.13 o posterior',
  refs: [
    ['asyncio', 'https://docs.python.org/3/library/asyncio.html'],
    ['pydantic-settings', 'https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/'],
    ['HTTPX', 'https://www.python-httpx.org/'],
    ['FastAPI', 'https://fastapi.tiangolo.com/es/'],
    ['SQLAlchemy', 'https://docs.sqlalchemy.org/en/21/'],
  ],
  source,
}
