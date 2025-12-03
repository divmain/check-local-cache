export interface PackagePurl {
  type: 'npm';
  name: string;
  version?: string;
}

export function createPurlString(components: PackagePurl): string {
  const { type, name, version } = components;
  let purl = `pkg:${type}/${name}`;
  if (version) {
    purl += `@${version}`;
  }
  return purl;
}

const semverRegExpSegments = [
  '(?<version>',
  '\\d+(?:\\.\\d+)*',
  '(?:',
  '[-.]',
  '[a-zA-Z0-9]+',
  '(?:[-.][a-zA-Z0-9]+)*',
  ')?',
  '(?:\\+[a-zA-Z0-9.]+)?',
  ')',
];

const npmUrlRegExp = new RegExp(
  [
    '^/',
    '(?:@(?<namespace>(?!=%2[fF])[^/]+)(?:/|%2[fF]))?',
    '(?<name>[^/]+)',
    '/-/',
    '\\k<name>-',
    ...semverRegExpSegments,
    '\\.tgz$',
  ].join('')
);

export function parseNpmUrlPath(urlOrPath: string): PackagePurl | null {
  const pathname = urlOrPath.startsWith('http')
    ? new URL(urlOrPath).pathname
    : urlOrPath;

  const match = pathname.match(npmUrlRegExp);
  if (!match?.groups) {
    return null;
  }

  const { namespace, name, version } = match.groups;

  return {
    type: 'npm',
    name: namespace ? `@${namespace}/${name!}` : name!,
    version,
  };
}
