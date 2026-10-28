import type { User } from '@/interfaces/user';
import { getCollection } from '@/services/pocketbase';
import { ref } from 'vue';


export async function useUser(id: string) {
    const user = ref<User>();
    const error = ref<string | null>(null);

    const filters: string[] = [];
    if (id) {
        filters.push(`id="${id}"`);
    }
       

    const filterString = filters.join(' %26%26 ');

    const params = {
        filter: filterString
    };

    try {
        const tempData = (await getCollection('users', params)).data;

        user.value = tempData.items[0] as User;
    }
    catch (err) {
        error.value = `Failed to fetch user: ${err}`;
        return {user, error};
    }

    return {user, error}
}
