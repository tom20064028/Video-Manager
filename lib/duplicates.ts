import type { Video } from './model';

export type DuplicateMember = Pick<Video, 'id' | 'relativePath' | 'size' | 'duration' | 'subtitleStatus' | 'fileHash'>;

export function groupDuplicates(videos: DuplicateMember[]) {
  const parents = videos.map((_, index) => index);
  function root(index: number) {
    while (index !== parents[index]) {
      parents[index] = parents[parents[index]];
      index = parents[index];
    }
    return index;
  }

  const hashes = new Map<string, number>();
  const latestBySize = new Map<number, number>();
  const entries = videos.map((video, index) => ({ video, index })).sort((a, b) => a.video.duration - b.video.duration);
  for (const { video, index } of entries) {
    const previous = latestBySize.get(video.size);
    if (previous !== undefined && video.duration - videos[previous].duration <= 1) {
      parents[root(index)] = root(previous);
    }
    latestBySize.set(video.size, index);
    if (video.fileHash) {
      const match = hashes.get(video.fileHash);
      if (match !== undefined) parents[root(index)] = root(match);
      hashes.set(video.fileHash, index);
    }
  }

  const groups = new Map<number, DuplicateMember[]>();
  for (const [index, video] of videos.entries()) {
    const key = root(index);
    const group = groups.get(key) ?? [];
    group.push(video);
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}
