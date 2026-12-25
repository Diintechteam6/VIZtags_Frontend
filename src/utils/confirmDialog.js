import Swal from 'sweetalert2';

/**
 * Show a theme-matched SweetAlert2 confirmation dialog.
 */
export async function confirmAction({
  title = 'Are you sure?',
  text = '',
  confirmText = 'Yes, Delete',
  icon = 'warning',
  confirmColor = '#5A010E',
} = {}) {
  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonColor: confirmColor,
    cancelButtonColor: '#64748b',
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancel',
    reverseButtons: true,
  });
  return result.isConfirmed;
}
