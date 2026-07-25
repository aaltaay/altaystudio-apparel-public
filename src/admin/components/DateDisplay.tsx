interface DateDisplayProps {
  date: string;
  showRelative?: boolean;
  showTime?: boolean;
}

export function DateDisplay({ date, showRelative = true, showTime = false }: DateDisplayProps) {
  const dateObj = new Date(date);
  const now = new Date();

  const formatRelative = (): string => {
    const diffMs = now.getTime() - dateObj.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 60) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return dateObj.toLocaleDateString();
  };

  const formatAbsolute = (): string => {
    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
    };

    if (dateObj.getFullYear() !== now.getFullYear()) {
      options.year = 'numeric';
    }

    if (showTime) {
      options.hour = 'numeric';
      options.minute = '2-digit';
    }

    return dateObj.toLocaleDateString('en-US', options);
  };

  if (showRelative) {
    return (
      <span title={dateObj.toLocaleString()} className="cursor-help">
        {formatRelative()}
      </span>
    );
  }

  return <span>{formatAbsolute()}</span>;
}

interface DaysSinceProps {
  date: string;
}

export function DaysSince({ date }: DaysSinceProps) {
  const dateObj = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return (
    <span className="tabular-nums">
      {days}d
    </span>
  );
}