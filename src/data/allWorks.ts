import { projects } from './projectData';
import { getAllComics } from '../utils/comicsLoader';

let worksCache: (Project | Comic)[] | null = null;

/** Portfolio entries plus comics. Loaded only by the works routes. */
export function getWorks(): (Project | Comic)[] {
  if (!worksCache) {
    worksCache = [...projects, ...getAllComics()];
  }
  return worksCache;
}
