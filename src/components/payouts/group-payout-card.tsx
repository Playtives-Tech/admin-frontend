'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { MdClose, MdDownload } from 'react-icons/md';
import { notify } from '@/lib/notify';
import { getGroupPayoutCard } from '@/lib/services/payout-share-card-service';
import { createGroupPayoutImage } from '@/lib/group-payout-card-image';

export function GroupPayoutCard({ batchId, onClose }: { batchId: string; onClose: () => void }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [png, setPng] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void getGroupPayoutCard(batchId)
      .then(createGroupPayoutImage)
      .then((blob) => {
        if (!active) return;
        setPng(blob);
        setImageUrl(URL.createObjectURL(blob));
      })
      .catch((cause) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not create group card');
      });
    return () => {
      active = false;
    };
  }, [batchId]);

  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );

  const download = () => {
    if (!png) return;
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = `playtives-group-payout-${batchId}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify.success('Group payout card downloaded');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Group payout card"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
        <header className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Group payout card</h2>
            <p className="text-xs text-muted-foreground">Preview and download</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border p-1.5"
          >
            <MdClose className="size-4" />
          </button>
        </header>
        <div className="min-h-0 overflow-auto bg-white p-2.5">
          {error ? (
            <p role="alert" className="p-4 text-xs text-red-600">
              {error}
            </p>
          ) : imageUrl ? (
            <Image
              src={imageUrl}
              alt="Verified group payout card"
              width={1080}
              height={1350}
              unoptimized
              className="h-auto w-full"
            />
          ) : (
            <p className="p-10 text-center text-xs text-muted-foreground">Preparing card…</p>
          )}
        </div>
        <footer className="border-t p-3">
          <button
            type="button"
            disabled={!png}
            onClick={download}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
          >
            <MdDownload className="size-4" /> Download PNG
          </button>
        </footer>
      </div>
    </div>
  );
}
