import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IpcResult } from '../../../shared/ipc';
import { MoreIcon } from '../../components/icons';
import { errorMessage, unwrap } from '../../lib/ipc';

interface MediaFileMenuProps {
  name: string;
  onShowInFolder: () => Promise<IpcResult<void>>;
  className?: string;
}

/** A small, always-visible actions menu for a managed media file. */
export function MediaFileMenu({ name, onShowInFolder, className = '' }: MediaFileMenuProps) {
  const { t } = useTranslation();
  const details = useRef<HTMLDetailsElement>(null);
  const [error, setError] = useState<unknown>(null);

  async function showInFolder() {
    setError(null);
    try {
      unwrap(await onShowInFolder());
      if (details.current !== null) details.current.open = false;
    } catch (caught) {
      setError(caught);
    }
  }

  return (
    <details ref={details} className={`media-file-menu ${className}`}>
      <summary
        className="media-file-menu__trigger"
        aria-label={t('media.fileActions', { name })}
        title={t('media.fileActions', { name })}
      >
        <MoreIcon />
      </summary>
      <div className="media-file-menu__panel">
        <button type="button" onClick={() => void showInFolder()}>
          {t('media.showInFolder')}
        </button>
        {error !== null && (
          <p className="media-file-menu__error" role="alert">
            {errorMessage(t, error)}
          </p>
        )}
      </div>
    </details>
  );
}
