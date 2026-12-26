import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { MerchantProfile } from '../../services/portalAuth';

/** A restaurant's login record, live: it appears by itself even if it is still being created. undefined = loading. */
export function useMerchantAccount(restaurantId: string) {
  const [account, setAccount] = useState<MerchantProfile | null | undefined>(undefined);
  useEffect(() => {
    setAccount(undefined);
    return onSnapshot(
      query(collection(db, 'merchants'), where('restaurantId', '==', restaurantId)),
      snap => {
        const d = snap.docs[0];
        setAccount(d ? ({ ...(d.data() as any), uid: d.id } as MerchantProfile) : null);
      },
      err => console.warn('Merchant account listener:', err)
    );
  }, [restaurantId]);
  return account;
}
