'use strict';

module.exports = (sequelize, DataTypes) => {
  const Volume = sequelize.define(
    'Volume',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      manga_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'mangas',
          key: 'id',
        },
      },
      nomor_volume: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      stok: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: 'volumes',
      timestamps: false,
    }
  );

  Volume.associate = (models) => {
    Volume.belongsTo(models.Manga, {
      foreignKey: 'manga_id',
      as: 'manga',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    Volume.hasMany(models.Rental, {
      foreignKey: 'volume_id',
      as: 'rentals',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  };

  return Volume;
};
