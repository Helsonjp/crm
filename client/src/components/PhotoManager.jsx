import { useRef } from 'react';
import { Icon } from './icons.jsx';

const MAX_PHOTOS = 20;

export default function PhotoManager({ photos = [], onChange, max = MAX_PHOTOS, disabled = false }) {
  const inputRef = useRef(null);

  const setPhotos = (next) => onChange(next);

  const addFiles = (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    const remaining = max - photos.length;
    if (remaining <= 0) return;
    const accepted = list.slice(0, remaining).map((file) => ({
      file,
      url: URL.createObjectURL(file),
      is_cover: photos.length === 0 && true,
    }));
    setPhotos([...photos, ...accepted]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const remove = (index) => {
    const item = photos[index];
    if (item?.url?.startsWith('blob:')) URL.revokeObjectURL(item.url);
    const next = photos.filter((_, i) => i !== index);
    const hadCover = item?.is_cover;
    if (hadCover && next.length && !next.some((p) => p.is_cover)) next[0].is_cover = true;
    setPhotos(next);
  };

  const move = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    setPhotos(next);
  };

  const setCover = (index) => {
    setPhotos(photos.map((p, i) => ({ ...p, is_cover: i === index })));
  };

  return (
    <div className="photo-manager">
      <div className="photo-grid">
        {photos.map((p, i) => (
          <div key={p.url + '-' + i} className={`photo-item ${p.is_cover ? 'is-cover' : ''}`}>
            <img src={p.url} alt={`Foto ${i + 1}`} />
            {p.is_cover && <span className="photo-cover-tag"><Icon.star /> Capa</span>}
            <span className="photo-num">{i + 1}</span>
            <div className="photo-actions">
              <button type="button" className="mini-btn" title="Mover para a esquerda" disabled={i === 0 || disabled} onClick={() => move(i, -1)}><Icon.chevronLeft /></button>
              <button type="button" className="mini-btn" title="Definir como capa" disabled={disabled} onClick={() => setCover(i)}><Icon.star /></button>
              <button type="button" className="mini-btn" title="Mover para a direita" disabled={i === photos.length - 1 || disabled} onClick={() => move(i, 1)}><Icon.chevronRight /></button>
              <button type="button" className="mini-btn danger" title="Remover" disabled={disabled} onClick={() => remove(i)}><Icon.trash /></button>
            </div>
          </div>
        ))}
        {photos.length < max && (
          <button type="button" className="photo-add" disabled={disabled} onClick={() => inputRef.current?.click()}>
            <Icon.plus />
            <span>Adicionar fotos</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => addFiles(e.target.files)}
      />
      <div className="photo-hint">
        <span>{photos.length}/{max} fotos</span>
        <span>·</span>
        <span>Clique na estrela para definir a capa</span>
      </div>
    </div>
  );
}
