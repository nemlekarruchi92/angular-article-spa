import {
  Component,
  Output,
  EventEmitter,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';

enum ArticleStatus {
  Backlog = 'Backlog',
  InReview = 'In-Review',
  Published = 'Published',
}

export interface Article {
  id: number;
  title: string;
  status: ArticleStatus;
}

type LaneKey = ArticleStatus;

@Component({
  selector: 'app-curation-lanes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './curation-lane.html',
  styleUrl: './curation-lane.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CurationLanesComponent {
  items: Article[] = [
    { id: 1, title: 'AI in Healthcare: Opportunities and Risks', status: ArticleStatus.Backlog },
    { id: 2, title: 'Sustainable Architecture Trends in 2025', status: ArticleStatus.Backlog },
    { id: 3, title: 'Architecture Trends in 2025', status: ArticleStatus.Published },
    { id: 4, title: 'AI trend', status: ArticleStatus.InReview },
  ];

  @Output() moved = new EventEmitter<{ id: number; to: ArticleStatus; toIndex: number }>();

  laneOrder: LaneKey[] = [
    ArticleStatus.Backlog,
    ArticleStatus.InReview,
    ArticleStatus.Published,
  ];

  lanes: Record<LaneKey, Article[]> = {
    [ArticleStatus.Backlog]: [],
    [ArticleStatus.InReview]: [],
    [ArticleStatus.Published]: [],
  };

  grabbed: { id: number; from: LaneKey } | null = null;

  ngOnInit() {
    this.rebuildLanes();
  }

  trackById = (_: number, a: Article) => a.id;

  /** ---------------- Mouse DnD ---------------- **/
  onDragStart(e: DragEvent, a: Article, from: LaneKey) {
    e.dataTransfer?.setData('text/plain', JSON.stringify({ id: a.id, from }));
    e.dataTransfer!.effectAllowed = 'move';
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'move';
  }

  onDrop(e: DragEvent, to: LaneKey) {
    e.preventDefault();
    const raw = e.dataTransfer?.getData('text/plain');
    if (!raw) return;
    const { id, from } = JSON.parse(raw) as { id: number; from: LaneKey };
    this.moveToLane(id, from, to);
  }

  /** ---------------- Keyboard DnD ---------------- **/
  onCardClickPick(a: Article, lane: LaneKey) {
    if (this.grabbed?.id === a.id) return;
    this.grabbed = { id: a.id, from: lane };
  }

  onCardKeydown(e: KeyboardEvent, a: Article, lane: LaneKey, index: number) {
    const key = e.key;
    const isGrabbed = this.grabbed?.id === a.id;

    if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      if (!this.grabbed) {
        this.grabbed = { id: a.id, from: lane };
      } else if (isGrabbed) {
        this.dropAt(a.id, lane, index);
      } else {
        this.grabbed = { id: a.id, from: lane };
      }
      return;
    }

    if (key === 'Escape' && this.grabbed) {
      this.grabbed = null;
      return;
    }

    // Reorder within lane
    if (isGrabbed && (key === 'ArrowUp' || key === 'ArrowDown')) {
      e.preventDefault();
      const dir = key === 'ArrowUp' ? -1 : 1;
      this.reorderWithinLane(lane, index, index + dir);
      return;
    }

    // Move between lanes
    if (isGrabbed && ((e.ctrlKey || e.altKey) && (key === 'ArrowLeft' || key === 'ArrowRight'))) {
      e.preventDefault();
      const currIdx = this.laneOrder.indexOf(lane);
      const nextIdx = key === 'ArrowLeft' ? currIdx - 1 : currIdx + 1;
      if (nextIdx >= 0 && nextIdx < this.laneOrder.length) {
        const to = this.laneOrder[nextIdx];
        this.moveToLane(a.id, lane, to);
      }
    }
  }

  onLaneKeydown(e: KeyboardEvent, lane: LaneKey) {
    if ((e.key === 'Enter' || e.key === ' ') && this.grabbed) {
      e.preventDefault();
      this.moveToLane(this.grabbed.id, this.grabbed.from, lane);
    }
  }

  onLaneClickDrop(lane: LaneKey) {
    if (this.grabbed) {
      this.moveToLane(this.grabbed.id, this.grabbed.from, lane);
    }
  }

  /** ---------------- Helpers ---------------- **/
  private rebuildLanes() {
    const next: Record<LaneKey, Article[]> = {
      [ArticleStatus.Backlog]: [],
      [ArticleStatus.InReview]: [],
      [ArticleStatus.Published]: [],
    };
    for (const a of this.items) {
      next[a.status].push(a);
    }
    this.lanes = next;
  }

  private dropAt(id: number, lane: LaneKey, toIndex: number) {
    const from = this.findLaneById(id);
    if (!from) return;
    if (from === lane) {
      const list = [...this.lanes[lane]];
      const currIndex = list.findIndex(x => x.id === id);
      if (currIndex === -1) return;
      const [item] = list.splice(currIndex, 1);
      const clamped = Math.max(0, Math.min(toIndex, list.length));
      list.splice(clamped, 0, item);
      this.lanes = { ...this.lanes, [lane]: list };
      this.moved.emit({ id, to: lane, toIndex: clamped });
      this.grabbed = null;
    } else {
      this.moveToLane(id, from, lane, toIndex);
    }
  }

  private reorderWithinLane(lane: LaneKey, fromIdx: number, toIdx: number) {
    const list = [...this.lanes[lane]];
    if (toIdx < 0 || toIdx >= list.length) return;
    const [item] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, item);
    this.lanes = { ...this.lanes, [lane]: list };
    this.moved.emit({ id: item.id, to: lane, toIndex: toIdx });
  }

  private moveToLane(id: number, from: LaneKey, to: LaneKey, toIndex?: number) {
    if (from === to) {
      this.dropAt(id, to, toIndex ?? this.lanes[to].length);
      return;
    }
    const fromList = [...this.lanes[from]];
    const toList = [...this.lanes[to]];
    const idx = fromList.findIndex(x => x.id === id);
    if (idx === -1) return;
    const [item] = fromList.splice(idx, 1);
    const newItem: Article = { ...item, status: to };
    const insertAt = toIndex !== undefined
      ? Math.max(0, Math.min(toIndex, toList.length))
      : toList.length;
    toList.splice(insertAt, 0, newItem);
    this.lanes = { ...this.lanes, [from]: fromList, [to]: toList };
    this.moved.emit({ id, to, toIndex: insertAt });
    this.grabbed = null;
  }

  private findLaneById(id: number): LaneKey | null {
    for (const lane of this.laneOrder) {
      if (this.lanes[lane].some(a => a.id === id)) return lane;
    }
    return null;
  }
}