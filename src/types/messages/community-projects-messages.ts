export type CommunityProjectsMessages = {
  featuredProjectCard: {
    title: string;
    open: string;
    seeAll: string;
    by: (author: string) => string;
    loading: string;
    error: string;
    retry: string;
  };
  projectOwnerActions: {
    title: string;
    hint: string;
    edit: string;
    remove: string;
  };
};
