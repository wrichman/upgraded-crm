import { type IconComponent } from 'twenty-ui/icon';

export type QuickSearchItem =
  | {
      kind: 'record';
      id: string;
      label: string;
      recordId: string;
      objectNameSingular: string;
      objectLabel: string;
      imageUrl?: string | null;
      avatarShape: 'square' | 'circle';
    }
  | {
      kind: 'action';
      id: string;
      label: string;
      description?: string;
      group: string;
      Icon: IconComponent;
      run: () => void;
    };
