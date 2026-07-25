import { useState, useRef } from 'react';
import { Upload, X, GripVertical, Loader2 } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface ProductImage {
  url: string;
  path?: string;
}

interface ProductImageManagerProps {
  images: ProductImage[];
  onChange: (images: ProductImage[]) => void;
  productId?: string;
}

function SortableImage({
  image,
  index,
  onRemove,
  isRemoving,
}: {
  image: ProductImage;
  index: number;
  onRemove: () => void;
  isRemoving: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.url });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden border-2 ${
        isDragging ? 'border-blue-500 shadow-lg' : 'border-slate-200'
      }`}
    >
      <img
        src={image.url}
        alt={`Product image ${index + 1}`}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="absolute top-1 left-1 p-1 bg-white/90 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-3 h-3 text-slate-600" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={isRemoving}
        className="absolute top-1 right-1 p-1 bg-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 disabled:opacity-50"
      >
        {isRemoving ? (
          <Loader2 className="w-3 h-3 text-white animate-spin" />
        ) : (
          <X className="w-3 h-3 text-white" />
        )}
      </button>
      {index === 0 && (
        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-blue-500 text-white text-[10px] font-bold rounded">
          Main
        </span>
      )}
    </div>
  );
}

export function ProductImageManager({ images, onChange, productId }: ProductImageManagerProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = images.findIndex((img) => img.url === active.id);
      const newIndex = images.findIndex((img) => img.url === over.id);
      onChange(arrayMove(images, oldIndex, newIndex));
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);

    try {
      const newImages: ProductImage[] = [];

      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        if (productId) {
          formData.append('productId', productId);
        }

        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-store-images`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: formData,
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          console.error('Upload failed:', errorData);
          continue;
        }

        const data = await response.json();
        newImages.push({ url: data.url, path: data.path });
      }

      onChange([...images, ...newImages]);
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = async (index: number) => {
    const image = images[index];
    setRemovingIndex(index);

    try {
      if (image.path) {
        await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-store-images`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ path: image.path }),
          }
        );
      }

      onChange(images.filter((_, i) => i !== index));
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setRemovingIndex(null);
    }
  };

  return (
    <div className="space-y-3">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={images.map((img) => img.url)}
          strategy={horizontalListSortingStrategy}
        >
          <div className="flex gap-3 overflow-x-auto pb-2">
            {images.map((image, index) => (
              <SortableImage
                key={image.url}
                image={image}
                index={index}
                onRemove={() => handleRemove(index)}
                isRemoving={removingIndex === index}
              />
            ))}
            <label
              className={`flex-shrink-0 w-24 h-24 rounded-lg border-2 border-dashed border-slate-300 hover:border-blue-500 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                isUploading ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              {isUploading ? (
                <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
              ) : (
                <>
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs text-slate-500">Upload</span>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                disabled={isUploading}
              />
            </label>
          </div>
        </SortableContext>
      </DndContext>
      <p className="text-xs text-slate-500">
        Drag to reorder. First image is the main product image.
      </p>
    </div>
  );
}
