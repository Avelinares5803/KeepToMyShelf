import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FieldErrorMessage, invalidProps } from '../../components/FieldErrorMessage';
import type { IpcResult } from '../../../shared/ipc';
import type { PickedImports } from '../../../shared/media';
import { errorMessage, IpcError, unwrap } from '../../lib/ipc';
import { formatFileSize } from '../../lib/media-url';
import { Problems } from './ImagesField';
import { MediaFileMenu } from './MediaFileMenu';
import { moveImage, preparedDocument, renameDocument, type FormDocument } from './media-form';
import { useFileDrop } from './use-file-drop';

interface DocumentsFieldProps {
  token: string;
  documents: readonly FormDocument[];
  onChange: (documents: readonly FormDocument[]) => void;
  /** The error of each document's name, by index, if any. */
  errorFor?: (index: number) => string | undefined;
  onShowInFolder?: (mediaId: number) => Promise<IpcResult<void>>;
}

/**
 * The item's PDF documents in the edit form, each with a name the user can change. They are
 * chosen or dropped on the field, kept as they are, without an import window, and saved in
 * this order with the item.
 */
export function DocumentsField({
  token,
  documents,
  onChange,
  errorFor = () => undefined,
  onShowInFolder,
}: DocumentsFieldProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [preparing, setPreparing] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);

  function pick(): Promise<void> {
    return importFrom(() =>
      window.api.media.pickDocuments({ token, filterName: t('media.documents.fileType') }),
    );
  }

  function dropped(files: readonly File[]): Promise<void> {
    if (files.length === 0) {
      setProblems([t('media.drop.notFiles')]);
      return Promise.resolve();
    }
    return importFrom(() =>
      window.api.media.prepareDropped({ token, expected: 'document', files }),
    );
  }

  /** Prepares the PDFs chosen or dropped; `request` resolves to null if nothing was chosen. */
  async function importFrom(request: () => Promise<IpcResult<PickedImports | null>>) {
    setPreparing(true);
    setProblems([]);
    try {
      const picked = unwrap(await request());
      if (picked === null) return;
      setProblems(
        picked.rejected.map(({ fileName, code }) =>
          t('media.images.rejected', {
            name: fileName,
            reason: errorMessage(t, new IpcError(code, code)),
          }),
        ),
      );
      onChange([...documents, ...picked.prepared.map(preparedDocument)]);
    } catch (caught) {
      setProblems([errorMessage(t, caught)]);
    } finally {
      setPreparing(false);
    }
  }

  const drop = useFileDrop({ enabled: !preparing, onDrop: (files) => void dropped(files) });

  return (
    <div className={`documents-field${drop.over ? ' drop-zone--over' : ''}`} {...drop.zoneProps}>
      {documents.length > 0 && (
        <ol className="document-list">
          {documents.map((document, index) => {
            const number = index + 1;
            const byteSize =
              document.source === 'existing' ? document.media.byteSize : document.prepared.byteSize;
            const errorId = `${id}-${document.key}-error`;
            const error = errorFor(index);
            return (
              <li key={document.key} className="document-list__item">
                <input
                  type="text"
                  className="document-list__name"
                  aria-label={t('media.documents.name', { number })}
                  value={document.label}
                  onChange={(event) =>
                    onChange(renameDocument(documents, index, event.target.value))
                  }
                  {...invalidProps(errorId, error)}
                />
                <span className="muted">{formatFileSize(byteSize, i18n.language)}</span>
                {document.source === 'prepared' && (
                  <span className="badge">{t('media.documents.new')}</span>
                )}
                {document.source === 'existing' && document.media.isMissing && (
                  <span className="badge">{t('media.view.missing')}</span>
                )}
                <span className="document-list__actions">
                  <button
                    type="button"
                    className="chip__button"
                    aria-label={t('media.documents.moveUp', { number })}
                    disabled={index === 0}
                    onClick={() => onChange(moveImage(documents, index, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="chip__button"
                    aria-label={t('media.documents.moveDown', { number })}
                    disabled={index === documents.length - 1}
                    onClick={() => onChange(moveImage(documents, index, 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="link-button link-button--danger"
                    aria-label={t('media.documents.removeLabel', { number })}
                    onClick={() => onChange(documents.filter((_, i) => i !== index))}
                  >
                    {t('media.documents.remove')}
                  </button>
                  {document.source === 'existing' && onShowInFolder !== undefined && (
                    <MediaFileMenu
                      name={document.label}
                      onShowInFolder={() => onShowInFolder(document.media.mediaId)}
                      className="media-file-menu--document"
                    />
                  )}
                </span>
                <FieldErrorMessage id={errorId} message={error} />
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <button
          type="button"
          className="button button--ghost"
          disabled={preparing}
          onClick={() => void pick()}
        >
          {t('media.documents.add')}
        </button>{' '}
        <span className="drop-hint">{t('media.documents.dropHint')}</span>
        {preparing && (
          <span className="muted" role="status">
            {' '}
            {t('media.documents.preparing')}
          </span>
        )}
      </div>
      <Problems problems={problems} />
    </div>
  );
}
