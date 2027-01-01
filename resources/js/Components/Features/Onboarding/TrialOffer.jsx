import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import CloseIcon from '@mui/icons-material/Close';

export default function TrialOffer({ offers, onDismiss }) {
    const [selected, setSelected] = useState(offers[0].id);
    const offer = offers.find((item) => item.id === selected) ?? offers[0];
    const form = useForm({});
    const dismiss = () => {
        if (form.processing) return;
        form.post(route('user.trials.dismiss'), { preserveScroll: true, onSuccess: onDismiss });
    };

    return (
        <Dialog open onClose={dismiss} className="relative z-[2000]">
            <DialogBackdrop className="fixed inset-0 bg-slate-950/50" />
            <div className="fixed inset-0 flex items-center justify-center p-4">
                <DialogPanel className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 text-gray-950 shadow-xl dark:bg-gray-900 dark:text-white">
                    <button type="button" onClick={dismiss} aria-label="Tutup penawaran" disabled={form.processing}
                        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                        <CloseIcon />
                    </button>
                    <img src="/images/study/toku-guide.webp" className="mx-auto h-24 w-24 object-contain" alt="" />
                    <DialogTitle className="mt-3 text-center text-2xl font-black">Coba gratis Hari 1–{offer.day_limit}</DialogTitle>
                    {offers.length > 1 ? (
                        <label className="mt-4 block text-sm font-bold">
                            Pilih kelas
                            <select value={offer.id} disabled={form.processing} onChange={(event) => setSelected(Number(event.target.value))}
                                className="mt-2 w-full rounded-xl border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-800">
                                {offers.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                            </select>
                        </label>
                    ) : <p className="mt-2 text-center font-bold">{offer.title}</p>}
                    <p className="mt-3 text-center text-sm leading-6 text-gray-600 dark:text-gray-300">
                        Belajar sesuai waktumu. Kamu bisa mengulang materi gratis kapan saja. {offer.has_package ? `Pilih paket untuk melanjutkan ke Hari ${offer.day_limit + 1}.` : 'Untuk melanjutkan setelah uji coba, gunakan Access Key dari admin.'}
                    </p>
                    {form.errors.trial && <p role="alert" className="mt-3 text-sm text-red-600">{form.errors.trial}</p>}
                    <button type="button" disabled={form.processing} onClick={() => form.post(route('user.trials.claim', offer.id))}
                        className="mt-5 min-h-12 w-full rounded-xl bg-emerald-700 px-4 font-bold text-white hover:bg-emerald-800 disabled:opacity-60">
                        {form.processing ? 'Memproses…' : 'Mulai uji coba'}
                    </button>
                    <button type="button" disabled={form.processing} onClick={dismiss}
                        className="mt-1 min-h-11 w-full rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
                        Nanti saja
                    </button>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
