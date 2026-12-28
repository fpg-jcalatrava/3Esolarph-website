/** Paths for native anchors, fetches and unoptimized images when hosted below a URL prefix. */
export function appPath(path:string){return `${process.env.NEXT_PUBLIC_BASE_PATH??''}${path}`}
