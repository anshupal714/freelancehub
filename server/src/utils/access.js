const idOf = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);

/** Admin, the task's client, or its assigned freelancer. Works with populated or raw refs. */
export const isParticipant = (user, task) =>
  !!user &&
  (user.role === 'admin' ||
    idOf(task.client) === String(user._id) ||
    (!!task.freelancer && idOf(task.freelancer) === String(user._id)));
