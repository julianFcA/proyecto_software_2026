"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import Camera from "@/components/icons/camera";
import X from "@/components/icons/x";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal/Modal";
import Select from "@/components/ui/Select";
import {
  PET_SPECIES,
  PET_SPECIES_LABELS,
  birthDateFromAgeYears,
  petAgeYears,
  type Pet,
  type PetPayload,
  type PetSpecies,
} from "@/lib/pets";
import {
  createPet as createPetRequest,
  PetsApiError,
  updatePet as updatePetRequest,
} from "@/lib/pets-api";

const SPECIES = PET_SPECIES;
const SPECIES_LABELS = SPECIES.map((species) => PET_SPECIES_LABELS[species]);

/** Razas de ejemplo por especie; la API acepta `breed` como texto libre. */
const BREEDS: Record<PetSpecies, readonly string[]> = {
  dog: ["Mestizo", "Golden Retriever", "Labrador", "Beagle", "Dachshund"],
  cat: ["Europeo común", "Siamés", "Persa", "Mestizo"],
  other: ["Ave", "Roedor", "Conejo", "Otro"],
};

const INITIAL_SPECIES: PetSpecies = "cat";

interface AddPetForm {
  name: string;
  species: PetSpecies;
  breed: string;
  age: string;
  weight: string;
}

const INITIAL_FORM: AddPetForm = {
  name: "",
  species: INITIAL_SPECIES,
  breed: BREEDS[INITIAL_SPECIES][0],
  age: "",
  weight: "",
};

function formFromPet(pet: Pet): AddPetForm {
  const age = petAgeYears(pet.birthDate);

  return {
    name: pet.name,
    species: pet.species,
    breed: pet.breed ?? BREEDS[pet.species][0],
    age: age === null ? "" : String(age),
    weight: pet.weight === null ? "" : String(pet.weight),
  };
}

interface FormErrors {
  name?: string;
  age?: string;
  weight?: string;
}

/* El Input y el Select del kit fijan fondo blanco en el control; el formulario
   del Modal usa el fondo #f1f3f5 definido para esta pieza. Se aplica desde el
   wrapper para no alterar los componentes compartidos. */
const INPUT_CLASSES = "[&_input]:bg-form-input [&_input]:border-form-border";
const SELECT_CLASSES = "[&>button]:bg-form-input";

export interface AddPetModalProps {
  /** Estado de apertura controlado por `MyPetsView`. */
  open: boolean;
  /** Cierra el modal (X, Cancelar o Escape). */
  onClose: () => void;
  /** Mascota a editar; sin valor, el modal registra una nueva. */
  pet?: Pet | null;
  /**
   * Notifica el guardado correcto para que la vista vuelva a consultar
   * `GET /api/pets` y muestre la lista actualizada.
   */
  onSaved: () => Promise<void>;
}

/**
 * Modal "Registrar Nueva Mascota" / "Editar Mascota" (`/my-pets`).
 *
 * Reutiliza el `Modal` (overlay + blur), `Input`, `Select` y `Button` del UI
 * Kit. Mantiene estado local del formulario, validación en cliente y la
 * dependencia Especie → Raza. Al guardar llama a `POST /api/pets` o
 * `PATCH /api/pets/[id]` con los campos propios de la mascota: el propietario
 * y los campos de ciclo de vida los administra el servidor a partir de la
 * sesión HTTP-only.
 *
 * La edad del formulario se convierte en `birthDate` (el campo del modelo); la
 * tarjeta vuelve a derivar la edad para mostrarla.
 *
 * La fotografía queda preparada en el modelo (`photoUrl`) pero todavía no se
 * sube: el bloque visual se mantiene en modo informativo, sin selector de
 * archivo, hasta la integración con Cloudinary.
 *
 * Escape cierra el modal (y limpia el formulario). Si el dropdown de un
 * `Select` está abierto, su propio `preventDefault` evita que Escape cierre
 * también el modal.
 */
export default function AddPetModal({
  open,
  onClose,
  pet = null,
  onSaved,
}: AddPetModalProps) {
  const isEditing = pet !== null;

  const [form, setForm] = useState<AddPetForm>(() =>
    pet ? formFromPet(pet) : { ...INITIAL_FORM },
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submitting = useRef(false);

  const resetForm = useCallback(() => {
    submitting.current = false;
    setForm({ ...INITIAL_FORM });
    setErrors({});
    setSaveError(null);
    setSaving(false);
  }, []);

  const handleClose = useCallback(() => {
    if (submitting.current) return;

    resetForm();
    onClose();
  }, [onClose, resetForm]);

  // Escape → cerrar. Un `Select` abierto ya hace preventDefault en su Escape.
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  const breedOptions = useMemo(() => {
    const options = BREEDS[form.species];
    return form.breed && !options.includes(form.breed)
      ? [form.breed, ...options]
      : options;
  }, [form.breed, form.species]);

  const handleSpeciesChange = (label: string) => {
    const species =
      SPECIES.find((value) => PET_SPECIES_LABELS[value] === label) ??
      INITIAL_SPECIES;

    setForm((current) => ({
      ...current,
      species,
      breed: BREEDS[species][0],
    }));
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const name = form.name.trim();

    if (!name) {
      next.name = "El nombre es obligatorio.";
    } else if (name.length < 2) {
      next.name = "El nombre debe tener al menos 2 caracteres.";
    } else if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/.test(name)) {
      next.name = "El nombre solo puede contener letras.";
    }

    const age = Number(form.age);
    if (!form.age) {
      next.age = "La edad es obligatoria.";
    } else if (!Number.isFinite(age) || age <= 0) {
      next.age = "Introduce una edad válida.";
    }

    const weight = Number(form.weight);
    if (!form.weight) {
      next.weight = "El peso es obligatorio.";
    } else if (!Number.isFinite(weight) || weight <= 0) {
      next.weight = "Introduce un peso válido.";
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    submitting.current = true;
    setSaveError(null);
    setSaving(true);

    const payload: PetPayload = {
      name: form.name.trim(),
      species: form.species,
      breed: form.breed,
      birthDate: birthDateFromAgeYears(Number(form.age)),
      weight: Number(form.weight),
    };

    try {
      if (pet) {
        await updatePetRequest(pet.id, payload);
      } else {
        await createPetRequest(payload);
      }

      await onSaved();
      resetForm();
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof PetsApiError
          ? error.message
          : "No pudimos guardar la mascota. Inténtalo de nuevo.",
      );
      submitting.current = false;
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <Modal labelledBy="add-pet-title">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-card bg-surface shadow-float">
        <header className="flex items-start justify-between gap-4 border-b border-form-border p-6">
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id="add-pet-title"
              className="text-form-title font-bold text-primary-500"
            >
              {isEditing ? "Editar Mascota" : "Registrar Nueva Mascota"}
            </h2>
            <p className="text-control-sm text-secondary">
              {isEditing
                ? "Actualiza los datos de tu mascota."
                : "Qué bueno tenerte de vuelta. Tu mascota te espera."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            aria-label="Cerrar"
            className="shrink-0 rounded-full p-1.5 text-primary-600 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-4 p-6">
            <Input
              label="Nombre"
              placeholder="Milo"
              value={form.name}
              onChange={(value) => {
                setForm((current) => ({ ...current, name: value }));
                if (errors.name) {
                  setErrors((current) => ({ ...current, name: undefined }));
                }
              }}
              error={errors.name}
              required
              className={INPUT_CLASSES}
            />

            <Select
              label="Especie"
              options={SPECIES_LABELS}
              value={PET_SPECIES_LABELS[form.species]}
              onChange={handleSpeciesChange}
              required
              className={SELECT_CLASSES}
            />

            <Select
              label="Raza"
              options={breedOptions}
              value={form.breed}
              onChange={(value) =>
                setForm((current) => ({ ...current, breed: value }))
              }
              required
              className={SELECT_CLASSES}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Edad"
                placeholder="9 años"
                value={form.age}
                onChange={(value) => {
                  setForm((current) => ({
                    ...current,
                    age: value.replace(/\D/g, ""),
                  }));
                  if (errors.age) {
                    setErrors((current) => ({ ...current, age: undefined }));
                  }
                }}
                error={errors.age}
                required
                className={INPUT_CLASSES}
              />

              <Input
                label="Peso"
                placeholder="10 Kg"
                value={form.weight}
                onChange={(value) => {
                  const normalized = value
                    .replace(/,/g, ".")
                    .replace(/[^\d.]/g, "");
                  const [integer, ...decimals] = normalized.split(".");
                  const clean = decimals.length
                    ? `${integer}.${decimals.join("")}`
                    : integer;

                  setForm((current) => ({ ...current, weight: clean }));
                  if (errors.weight) {
                    setErrors((current) => ({
                      ...current,
                      weight: undefined,
                    }));
                  }
                }}
                error={errors.weight}
                required
                className={INPUT_CLASSES}
              />
            </div>

            <p className="text-note text-secondary">
              * Campos obligatorios. Puedes editar estos datos más adelante.
            </p>

            <div className="flex flex-col items-center gap-4 rounded-card border-[1.5px] border-dashed border-form-border-dashed bg-form-surface p-6 text-center md:flex-row md:text-left">
              <span className="flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-chip bg-chip text-primary-500">
                {pet?.photoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={pet.photoUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Camera className="size-7" aria-hidden="true" />
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 md:items-start">
                <p className="text-control font-bold text-ink">
                  Fotografía de la mascota
                </p>
                <p className="text-support text-secondary">
                  La subida de fotos estará disponible próximamente. Por ahora
                  guardamos los datos de tu mascota.
                </p>
                {pet?.photoUrl ? (
                  <p className="max-w-full truncate text-note text-primary-600">
                    Fotografía actual cargada
                  </p>
                ) : null}
              </div>
            </div>

            {saveError ? (
              <p role="alert" className="text-note text-accent">
                {saveError}
              </p>
            ) : null}
          </div>

          <footer className="grid grid-cols-1 gap-4 border-t border-form-border p-6 md:grid-cols-2">
            <Button
              type="secondary"
              label="Cancelar"
              state={saving ? "disabled" : "default"}
              onClick={handleClose}
              className="w-full justify-center text-form-cancel"
            />
            <Button
              submit
              label={isEditing ? "Guardar cambios" : "Guardar"}
              state={saving ? "loading" : "default"}
              className="w-full justify-center"
            />
          </footer>
        </form>
      </div>
    </Modal>
  );
}
