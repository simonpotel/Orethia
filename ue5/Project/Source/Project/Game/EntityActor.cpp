// acteur représentant une entité dans le monde

#include "Game/EntityActor.h"
#include "UObject/ConstructorHelpers.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "glTFRuntimeFunctionLibrary.h"

AEntityActor::AEntityActor()
{
	PrimaryActorTick.bCanEverTick = true;

	// Création de la racine
	SceneRoot = CreateDefaultSubobject<USceneComponent>(TEXT("SceneRoot"));
	RootComponent = SceneRoot;

	// Création du mesh statique
	MeshComponent = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Mesh"));
	MeshComponent->SetupAttachment(SceneRoot);       

	// Création du mesh squelettique
	SkeletalMeshComponent = CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("SkeletalMesh"));
	SkeletalMeshComponent->SetupAttachment(SceneRoot);
	SkeletalMeshComponent->SetVisibility(false); // Caché par défaut

	// On laisse LoadMesh décider des scales/rotations
    MeshComponent->SetRelativeScale3D(FVector(1.0f));
    MeshComponent->SetRelativeRotation(FRotator(0.0f, 0.0f, 0.0f));
	SkeletalMeshComponent->SetRelativeScale3D(FVector(1.0f));
	SkeletalMeshComponent->SetRelativeRotation(FRotator(0.0f, 0.0f, 0.0f));
}

void AEntityActor::Initialize(const FEntityState& State)
{
	// conversion des unités (serveur en mètres, unreal en cm)
	// on ajoute +100 en Z pour éviter que les objets soient enterrés (fix "trop bas")
	CurrentPos = (State.Position * 100.0f) + FVector(0, 0, 100.0f);
	TargetPos = CurrentPos;
	TargetRot = State.Rotation;
	Destination = (State.Destination * 100.0f) + FVector(0, 0, 100.0f);
	Velocity = State.Velocity * 100.0f;
	LastDestination = Destination;
	bArrived = true;
	
	SetActorLocation(CurrentPos);
	SetActorRotation(TargetRot);
	SetActorScale3D(FVector(State.Scale));
	
	// charge le modèle si spécifié
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}

	// Joue l'animation initiale
	UpdateAnimation(State.AnimId);
}

void AEntityActor::UpdateTarget(const FEntityState& State)
{
	// ajout offset Z
	TargetPos = (State.Position * 100.0f) + FVector(0, 0, 100.0f);
	TargetRot = State.Rotation;
	Destination = (State.Destination * 100.0f) + FVector(0, 0, 100.0f);
	Velocity = State.Velocity * 100.0f;
	
	SetActorScale3D(FVector(State.Scale));
	
	// détection d'un nouveau mouvement (changement de destination)
	if (!Destination.Equals(LastDestination, 1.0f))
	{
		LastDestination = Destination;
		CurrentPos = TargetPos;
		bArrived = false;
	}
	
	if (!State.ModelPath.IsEmpty() && State.ModelPath != CurrentModelPath)
	{
		LoadMesh(State.ModelPath);
	}
	
	// Mise à jour de l'animation
	UpdateAnimation(State.AnimId);
}

void AEntityActor::UpdateMove(const FPacketEntityMove& Move)
{
	// mise à jour optimisée pour les mouvements fréquents + offset Z
	TargetPos = (Move.Position * 100.0f) + FVector(0, 0, 100.0f);
	TargetRot = Move.Rotation;
	Destination = (Move.Destination * 100.0f) + FVector(0, 0, 100.0f);
	Velocity = Move.Velocity * 100.0f;
	
	// détection d'un nouveau mouvement
	if (!Destination.Equals(LastDestination, 1.0f))
	{
		LastDestination = Destination;
		CurrentPos = TargetPos;
		bArrived = false;
	}

	// Mise à jour de l'animation en fonction du mouvement
	// Si AnimId est fourni dans le paquet de mouvement, on l'utilise
	UpdateAnimation(Move.MoveAnimId);
}

void AEntityActor::UpdateAnimation(int32 AnimId)
{
	if (!SkeletalMeshComponent || !SkeletalMeshComponent->IsVisible())
	{
		return;
	}

	if (Animations.IsValidIndex(AnimId))
	{
		UAnimSequence* AnimToPlay = Animations[AnimId];
		if (SkeletalMeshComponent->AnimationData.AnimToPlay != AnimToPlay)
		{
			SkeletalMeshComponent->PlayAnimation(AnimToPlay, true); 
		}
	}
	else
	{
		UE_LOG(LogTemp, Warning, TEXT("[AEntityActor] UpdateAnimation Failed: Invalid AnimId %d (NumAnims: %d)"), AnimId, Animations.Num());
	}
}

void AEntityActor::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
	
	// interpolation de position
	bool bIsMoving = !Velocity.IsNearlyZero();
	
	if (bIsMoving || !bArrived)
	{
		if (bIsMoving)
		{
			// dead reckoning: utilise la vélocité pour prédire la position
			CurrentPos += Velocity * DeltaTime;
		}
		else
		{
			// lerp vers la destination
			FVector Delta = Destination - CurrentPos;
			float DistSq = Delta.SizeSquared();
			
			if (DistSq > EntityInterpolation::SNAP_THRESHOLD_SQ)
			{
				// interpolation douce
				CurrentPos += Delta * EntityInterpolation::LERP_FACTOR;
			}
			else if (DistSq > 0.01f)
			{
				// snap à la destination
				CurrentPos = Destination;
				bArrived = true;
			}
			else
			{
				bArrived = true;
			}
		}
	}
	
	// application de la position calculée
	SetActorLocation(CurrentPos);
	
	// interpolation de rotation (slerp)
	FRotator CurrentRot = GetActorRotation();
	if (!CurrentRot.Equals(TargetRot, 0.5f))
	{
		SetActorRotation(FMath::RInterpTo(CurrentRot, TargetRot, DeltaTime, 10.0f));
	}
}

void AEntityActor::LoadMesh(const FString& Path)
{
	FString BaseDir = FPaths::ProjectContentDir();
	FString RelPath = TEXT("Models/") + Path;
	FString FullPath = FPaths::ConvertRelativePathToFull(BaseDir + RelPath);
	
	UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Loading Mesh: %s (Full: %s)"), *Path, *FullPath);
	
	if (!FPaths::FileExists(FullPath))
	{
		UE_LOG(LogTemp, Error, TEXT("[AEntityActor] File NOT FOUND: %s"), *FullPath);
		return;
	}

	// Debug: Vérifier la date du fichier pour être sûr que c'est le nouveau
	FDateTime FileTimeStamp = IFileManager::Get().GetTimeStamp(*FullPath);
	UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Loading File: %s | Modified: %s"), *Path, *FileTimeStamp.ToString());

	// configuration gltfruntime
	FglTFRuntimeConfig Config;

	// Chargement de l'asset runtime
	UglTFRuntimeAsset* Asset = UglTFRuntimeFunctionLibrary::glTFLoadAssetFromFilename(FullPath, false, Config);
	if (!Asset)
	{
		UE_LOG(LogTemp, Error, TEXT("[AEntityActor] FAILED to load glTF Asset: %s"), *Path);
		return;
	}
	
	CurrentAsset = Asset;
	Animations.Empty();

	// TENTATIVE 1: Charger comme Skeletal Mesh (avec anims)
	// On le fait si le nom contient "Adventurer" ou si on détecte des anims
	bool bIsAdventurer = Path.Contains(TEXT("Adventurer")); // Simple heuristique
	USkeletalMesh* NewSkelMesh = nullptr;

	if (bIsAdventurer)
	{
		FglTFRuntimeSkeletalMeshConfig SkelConfig;
		NewSkelMesh = Asset->LoadSkeletalMesh(0, 0, SkelConfig);
	}

	if (NewSkelMesh)
	{
		// C'est un perso animé !
		MeshComponent->SetVisibility(false);
		SkeletalMeshComponent->SetVisibility(true);
		SkeletalMeshComponent->SetSkeletalMesh(NewSkelMesh);
		CurrentModelPath = Path;

		// Charger toutes les animations
		FglTFRuntimeSkeletalAnimationConfig AnimConfig;
		Animations = Loaded;
		int32 NumAnims = Asset->GetNumAnimations();
		for (int32 i = 0; i < NumAnims; i++)
		{
			UAnimSequence* Anim = Asset->LoadSkeletalAnimation(NewSkelMesh, i, AnimConfig);
			if (Anim)
			{
				Animations.Add(Anim);
			}
		}

		UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Loaded as SKELETAL Mesh: %s (%d animations)"), *Path, Animations.Num());

		// --- LOGIQUE ADAPTATIVE (Skeletal) ---
		
			// 1. Rotation Fix
			// User confirmed "Head Down" with Pitch -90. Trying Pitch 90.0f to stand Upright.
			SkeletalMeshComponent->SetRelativeRotation(FRotator(90.0f, 0.0f, 0.0f)); 
			
			// 2. Scale Fix
			// User requested dividing by 4 again (0.05 -> 0.0125).
			FBoxSphereBounds Bounds = NewSkelMesh->GetBounds();
			SkeletalMeshComponent->SetRelativeScale3D(FVector(0.0125f));
			
			// 3. Flicker Fix (Occlusion Culling)
			// Small scale objects often get culled incorrectly. Increasing BoundsScale helps.
			SkeletalMeshComponent->SetBoundsScale(10.0f);
	}
	else
	{
		// Fallback: Chargement standard Static Mesh
		SkeletalMeshComponent->SetVisibility(false);
		MeshComponent->SetVisibility(true);

		FglTFRuntimeStaticMeshConfig MeshConfig;
		UStaticMesh* NewMesh = Asset->LoadStaticMesh(0, MeshConfig);
		
		if (NewMesh)
		{
			FBoxSphereBounds Bounds = NewMesh->GetBounds();
			UE_LOG(LogTemp, Display, TEXT("[AEntityActor] SUCCESS loading STATIC mesh for %s. Bounds: %s"), *Path, *Bounds.ToString());
			
			MeshComponent->SetStaticMesh(NewMesh);
			CurrentModelPath = Path;

			// --- LOGIQUE ADAPTATIVE DE CORRECTION ---
			
			// 1. Rotation : 
			// - MAPS : Verticales (Y-up) -> -90 Pitch
			// - LOGS (Truncks) : Souvent debout, on veut les coucher -> -90 Pitch ou autre
			bool bIsMap = Path.Contains(TEXT("maps/"));
			bool bIsLog = Path.Contains(TEXT("Log")); // "Wood Log", etc.

			if (bIsMap || bIsLog)
			{
				MeshComponent->SetRelativeRotation(FRotator(-90.0f, 0.0f, 0.0f));
			}
			else
			{
				MeshComponent->SetRelativeRotation(FRotator(0.0f, 0.0f, 0.0f));
			}
			
			if (bIsMap)
			{
				// User requested to raise the map by 89899.0 units
				MeshComponent->SetRelativeLocation(FVector(0.0f, 0.0f, 89899.0f));
				UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Raising Map %s by 89899.0"), *Path);
			}

			// 2. Scale Fix
			float MaxExtent = Bounds.BoxExtent.GetMax();
			
			if (MaxExtent < 5.0f)
			{
				UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Asset %s is SMALL. Applying Scale x100."), *Path);
				MeshComponent->SetRelativeScale3D(FVector(100.0f));
			}
			else
			{
				UE_LOG(LogTemp, Display, TEXT("[AEntityActor] Asset %s is LARGE. Keeping Scale x1."), *Path);
				MeshComponent->SetRelativeScale3D(FVector(1.0f));
			}
		}
		else
		{
			UE_LOG(LogTemp, Error, TEXT("[AEntityActor] FAILED to extract StaticMesh from %s"), *Path);
		}
	}
}
