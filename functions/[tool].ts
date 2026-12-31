import type { Env } from '../worker/src/types';
import { renderToolSsrResponse } from './_shared/tools-meta';

export const onRequestGet: PagesFunction<Env> = async context => {
  const raw = context.params.tool;
  const slug = Array.isArray(raw) ? raw[0] : String(raw || '');
  return renderToolSsrResponse(context, slug, 'en');
};
