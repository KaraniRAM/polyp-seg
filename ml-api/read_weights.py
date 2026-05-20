import h5py

print("\n=== LAYERS STORED IN YOUR WEIGHTS FILE ===\n")

with h5py.File("model.weights.h5", "r") as f:

    def print_layer(name, obj):
        if isinstance(obj, h5py.Dataset):
            print(f"  {name}  -->  shape: {obj.shape}")
        elif isinstance(obj, h5py.Group):
            print(f"\n[Layer] {name}")

    f.visititems(print_layer)