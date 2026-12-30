import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { DEMO_GROUP_BUYS, DEMO_HUBS } from '../data/demoData';
import { db } from '../lib/firebase';
import { CollectionHub, GroupBuy } from '../types';

interface DataContextValue {
  groupBuys: GroupBuy[];
  hubs: CollectionHub[];
  loadingCatalog: boolean;
  usingDemoCatalog: boolean;
  refreshCatalog: () => Promise<void>;
}

const DataContext = createContext<DataContextValue>({
  groupBuys: DEMO_GROUP_BUYS,
  hubs: DEMO_HUBS,
  loadingCatalog: false,
  usingDemoCatalog: true,
  refreshCatalog: async () => {},
});

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [groupBuys, setGroupBuys] = useState<GroupBuy[]>(DEMO_GROUP_BUYS);
  const [hubs, setHubs] = useState<CollectionHub[]>(DEMO_HUBS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [usingDemoCatalog, setUsingDemoCatalog] = useState(true);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [gbSnap, hubSnap] = await Promise.all([
        getDocs(query(collection(db, 'group_buys'), limit(24))),
        getDocs(query(collection(db, 'collection_hubs'), where('status', '==', 'approved'), limit(24))),
      ]);

      if (!gbSnap.empty) {
        const liveGbs = gbSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GroupBuy, 'id'>),
        }));
        setGroupBuys(liveGbs);
        setUsingDemoCatalog(liveGbs.every((item) => item.isDemoData));
      } else {
        setGroupBuys(DEMO_GROUP_BUYS);
        setUsingDemoCatalog(true);
      }

      if (!hubSnap.empty) {
        const liveHubs = hubSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionHub, 'id'>),
        }));
        setHubs(liveHubs);
      } else {
        setHubs(DEMO_HUBS);
      }
    } catch {
      // Keep clearly labelled demo catalog available for public browsing.
      setGroupBuys(DEMO_GROUP_BUYS);
      setHubs(DEMO_HUBS);
      setUsingDemoCatalog(true);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  return (
    <DataContext.Provider
      value={{
        groupBuys,
        hubs,
        loadingCatalog,
        usingDemoCatalog,
        refreshCatalog,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}
