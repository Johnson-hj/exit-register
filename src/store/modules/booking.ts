import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Contact {
  id: string
  name: string
  avatar?: string
  department?: string
}

export const useBookingStore = defineStore('booking', () => {
  // 当前正在预定的会议室信息
  const roomId = ref('')
  const roomName = ref('')
  
  // 选中的参会人
  const selectedContacts = ref<Contact[]>([])
  
  // 选中的时间段
  const selectedDate = ref('')
  const startHour = ref(0)
  const endHour = ref(0)
  
  function setContacts(contacts: Contact[]) {
    selectedContacts.value = contacts
  }
  
  function clearContacts() {
    selectedContacts.value = []
  }

  function addContact(contact: Contact) {
    if (!selectedContacts.value.find(c => c.id === contact.id)) {
      selectedContacts.value.push(contact)
    }
  }

  function removeContact(contactId: string) {
    selectedContacts.value = selectedContacts.value.filter(c => c.id !== contactId)
  }

  return {
    roomId,
    roomName,
    selectedContacts,
    selectedDate,
    startHour,
    endHour,
    setContacts,
    clearContacts,
    addContact,
    removeContact,
  }
})
